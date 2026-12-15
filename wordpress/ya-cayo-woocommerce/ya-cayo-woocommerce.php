<?php
/**
 * Plugin Name: Ya Cayó para WooCommerce
 * Description: Cobro CoDi confirmado por el servidor. El pedido se marca pagado solo cuando el backend de Ya Cayó (AWS) confirma con pey un pago del total exacto; nunca por el regreso del navegador.
 * Version: 0.1.0
 * Requires Plugins: woocommerce
 * License: MIT
 *
 * Security model: only this store's server talks to the backend, signing each request (Standard Webhooks HMAC) with
 * the shared secret configured in the gateway settings. The browser never creates or confirms a charge.
 */
if (!defined('ABSPATH')) {
	exit;
}

const YACAYO_STORE = 'wc'; // one store per backend deployment (each merchant runs its own instance and pey key)

/** Standard Webhooks signature: v1,base64(HMAC-SHA256(key, "id.ts.body")); secret is whsec_<base64 key>. */
function yacayo_sign($secret, $id, $ts, $body) {
	$key = base64_decode(preg_replace('/^whsec_/', '', $secret), true);
	return 'v1,' . base64_encode(hash_hmac('sha256', $id . '.' . $ts . '.' . $body, (string) $key, true));
}

/** WooCommerce totals are decimal strings ("30.00"): integer cents, half up. */
function yacayo_cents($total) {
	return (int) round(((float) $total) * 100);
}

function yacayo_settings() {
	return (array) get_option('woocommerce_yacayo_settings', array());
}

function yacayo_payload($op, $order) {
	// orderKey: WooCommerce's random per-order key; ids restart if the store is reinstalled, the key does not repeat.
	return array('op' => $op, 'store' => YACAYO_STORE, 'order' => (string) $order->get_id(),
		'orderKey' => $order->get_order_key(), 'totalCents' => yacayo_cents($order->get_total()),
		'currency' => $order->get_currency());
}

/** Signed POST /api/store. Returns [http code (0 = network error), decoded body or null]. */
function yacayo_call($payload) {
	$s = yacayo_settings();
	$base = rtrim($s['api_base'] ?? '', '/');
	if (strpos($base, 'https://') !== 0) {
		return array(0, null); // an answer over plain HTTP is not signed: never send nor believe it (is_available() checks it too)
	}
	$body = wp_json_encode($payload);
	$id = 'msg_' . wp_generate_uuid4();
	$ts = (string) time();
	$r = wp_remote_post($base . '/api/store', array(
		'timeout' => 25,
		'headers' => array('content-type' => 'application/json', 'webhook-id' => $id, 'webhook-timestamp' => $ts,
			'webhook-signature' => yacayo_sign($s['secret'] ?? '', $id, $ts, $body)),
		'body' => $body,
	));
	if (is_wp_error($r)) {
		return array(0, null);
	}
	$data = json_decode(wp_remote_retrieve_body($r), true);
	return array((int) wp_remote_retrieve_response_code($r), is_array($data) ? $data : null);
}

/** True if the backend's answer is about exactly this order: store, order id and key, total in cents and currency. */
function yacayo_matches($r, $p) {
	return is_array($r) && ($r['store'] ?? null) === $p['store'] && ($r['order'] ?? null) === $p['order']
		&& is_string($p['orderKey']) && $p['orderKey'] !== '' && ($r['orderKey'] ?? null) === $p['orderKey']
		&& ($r['amountCents'] ?? null) === $p['totalCents'] && ($r['currency'] ?? null) === $p['currency'];
}

/**
 * True if a payment was already applied to this order: paid now, or carrying the transaction id that payment_complete()
 * stores and WooCommerce keeps after a later cancellation. A cancelled order that was never paid has none, so its late
 * payment is still recorded (the cron includes those), but a paid-then-cancelled one is never reopened.
 */
function yacayo_applied($order) {
	return $order->is_paid() || (string) $order->get_transaction_id() !== '';
}

/**
 * Asks the backend (signed) and marks the order paid only on a matching, confirmed payment. Idempotent: an already
 * applied order is never touched, and a lost response is recovered by asking again (status is a read). Returns the
 * status seen; «paid» only if the stored order shows the payment. A confirmed payment that could not be applied
 * returns «applying» (transient: ask again) or «mismatch» (the total or currency changed after the charge: the shop
 * must resolve it by hand). «review»: the backend holds a payment of this order that needs a person (wrong amount, late,
 * duplicate) and none is confirmed. null = unknown (query failed or the answer is not about this order).
 */
function yacayo_sync($order) {
	if (!$order || $order->get_payment_method() !== 'yacayo') {
		return null;
	}
	if (yacayo_applied($order)) {
		return 'paid';
	}
	$p = yacayo_payload('status', $order);
	list($code, $r) = yacayo_call($p);
	if ($code !== 200 || !yacayo_matches($r, $p)) {
		return null;
	}
	if ($r['status'] === 'paid' && is_string($r['transactionId'] ?? null) && $r['transactionId'] !== '') {
		yacayo_complete($order->get_id(), $p, $r['transactionId']);
		// Judge by a fresh read, whatever it returned: WooCommerce swallows save() errors, so even a `true` from
		// payment_complete() may not be persisted, and another request may have completed it instead.
		wp_cache_flush_runtime();
		$fresh = wc_get_order($order->get_id());
		if ($fresh && yacayo_applied($fresh)) {
			return 'paid';
		}
		if ($fresh && (yacayo_cents($fresh->get_total()) !== $p['totalCents'] || $fresh->get_currency() !== $p['currency'])) {
			return 'mismatch';
		}
		return 'applying';
	}
	if (($r['review'] ?? false) === true) {
		return 'review'; // a payment awaits a person and none is confirmed: never invite a second payment
	}
	return $r['status'];
}

/**
 * Completes the payment once even if two requests (two thank-you tabs, or a tab and the cron) got the same confirmed
 * answer: a per-order MySQL named lock (GET_LOCK, owned by this DB connection: only its owner releases it, and the
 * server frees it if the request dies, so there is no stale lock to recover), then a fresh read of the order inside
 * the lock, which must still be unpaid and have the same total and currency. Needs MySQL or MariaDB (what WordPress
 * runs on; a SQLite drop-in would never complete a payment). Returns true only if this call completed it.
 */
function yacayo_complete($order_id, $p, $transaction_id) {
	global $wpdb;
	// Named locks are global to the MySQL server: scope the name to this install (database + table prefix), <= 64 chars.
	$lock = 'yacayo_' . substr(md5(DB_NAME . $wpdb->prefix), 0, 12) . '_' . (int) $order_id;
	if ((string) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 0)', $lock)) !== '1') {
		return false; // another request is completing it; it re-reads too, so nothing is lost
	}
	try {
		// wc_get_order() returns this request's cached copy (OrderCache, HPOS data and meta caches, post cache: all on
		// wp_cache), loaded before the lock and maybe before another request changed the total or paid it. Drop this
		// request's in-memory cache so the read below comes from the database (or the shared persistent cache, which
		// WooCommerce invalidates on save). Fail closed if the object cache cannot do it: the next sync retries.
		// ponytail: flushes the whole runtime cache, once per confirmed payment; per-key deletes if that ever costs.
		if (!wp_cache_flush_runtime()) {
			return false;
		}
		$fresh = wc_get_order($order_id);
		// Same order, not just the same id: the key and the gateway must still be the ones the answer was matched against.
		if (!$fresh || yacayo_applied($fresh) || yacayo_cents($fresh->get_total()) !== $p['totalCents']
			|| $fresh->get_currency() !== $p['currency'] || $fresh->get_order_key() !== $p['orderKey']
			|| $fresh->get_payment_method() !== 'yacayo') {
			return false;
		}
		return (bool) $fresh->payment_complete($transaction_id); // false = WooCommerce could not apply it
	} finally {
		$wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $lock));
	}
}

add_action('before_woocommerce_init', function () {
	if (class_exists('\Automattic\WooCommerce\Utilities\FeaturesUtil')) {
		\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
	}
});

add_action('plugins_loaded', function () {
	if (!class_exists('WC_Payment_Gateway')) {
		return;
	}

	// ponytail: classic checkout only (shortcode [woocommerce_checkout]); add a Checkout block integration if needed.
	class YaCayo_Gateway extends WC_Payment_Gateway {
		public function __construct() {
			$this->id = 'yacayo';
			$this->method_title = 'Ya Cayó (CoDi)';
			$this->method_description = 'Cobro CoDi con QR; el pedido se marca pagado solo cuando el servidor confirma el pago del total exacto.';
			$this->has_fields = false;
			$this->init_form_fields();
			$this->init_settings();
			$this->title = $this->get_option('title');
			add_action('woocommerce_update_options_payment_gateways_' . $this->id, array($this, 'process_admin_options'));
		}

		public function init_form_fields() {
			$this->form_fields = array(
				'enabled' => array('title' => 'Activar', 'type' => 'checkbox', 'label' => 'Cobrar con CoDi (Ya Cayó)', 'default' => 'no'),
				'title' => array('title' => 'Título', 'type' => 'text', 'default' => 'CoDi (QR desde tu app bancaria)'),
				'api_base' => array('title' => 'URL del backend', 'type' => 'text', 'description' => 'HTTPS, sin / final.'),
				'secret' => array('title' => 'Secreto de la tienda', 'type' => 'password', 'description' => 'whsec_…; el mismo que /yacayo/store-secret en AWS.'),
				'sync' => array('title' => 'Productos', 'type' => 'sync'),
			);
		}

		/** «Sincronizar productos»: a POST with its own nonce (formaction), apart from saving the settings. */
		public function generate_sync_html($key, $data) {
			$notice = get_transient('yacayo_sync_notice_' . get_current_user_id());
			if ($notice) {
				delete_transient('yacayo_sync_notice_' . get_current_user_id());
			}
			ob_start();
			echo '<tr valign="top"><th scope="row" class="titledesc">Productos</th><td class="forminp">';
			wp_nonce_field('yacayo_sync', 'yacayo_nonce');
			echo '<input type="hidden" name="action" value="yacayo_sync">'
				. '<button type="submit" class="button" formmethod="post" formaction="' . esc_url(admin_url('admin-post.php')) . '">Sincronizar productos</button>'
				. '<p class="description">Copia nombre y precio del catálogo de la caja a productos de WooCommerce (un solo sentido; no borra nada). Guarda los ajustes antes.</p>';
			if ($notice) {
				echo '<p><strong>' . esc_html($notice) . '</strong></p>';
			}
			echo '</td></tr>';
			return ob_get_clean();
		}

		public function is_available() {
			return parent::is_available() && get_woocommerce_currency() === 'MXN'
				&& strpos((string) $this->get_option('api_base'), 'https://') === 0 && $this->get_option('secret');
		}

		public function process_payment($order_id) {
			$order = wc_get_order($order_id);
			$p = yacayo_payload('create', $order);
			list($code, $r) = yacayo_call($p);
			if (!in_array($code, array(200, 201), true) || !yacayo_matches($r, $p)
				|| !preg_match('#^/pay/[A-Za-z0-9_-]+$#', (string) ($r['payPath'] ?? ''))) {
				$msg = is_array($r) && is_string($r['error'] ?? null) ? $r['error'] : 'No se pudo crear el cobro CoDi; intenta de nuevo.';
				wc_add_notice(esc_html($msg), 'error');
				return array('result' => 'failure');
			}
			$order->update_meta_data('_yacayo_pay_path', $r['payPath']);
			$order->save();
			if ($r['status'] === 'paid') {
				yacayo_sync($order); // re-submitted after paying: confirm through the normal path
			}
			return array('result' => 'success', 'redirect' => $this->get_return_url($order));
		}
	}

	add_filter('woocommerce_payment_gateways', function ($g) {
		$g[] = 'YaCayo_Gateway';
		return $g;
	});
});

/** The cashier's catalog, validated: id, name (no tags) and price in whole cents. Anything else is dropped; null = no usable answer. */
function yacayo_catalog_items($r) {
	if (!is_array($r) || !is_array($r['items'] ?? null) || count($r['items']) > 30) {
		return null;
	}
	$out = array();
	foreach ($r['items'] as $i) {
		$id = is_array($i) ? ($i['id'] ?? null) : null;
		$name = is_array($i) ? ($i['name'] ?? null) : null;
		$cents = is_array($i) ? ($i['priceCents'] ?? null) : null;
		if (is_string($id) && preg_match('/^[a-z0-9_-]{1,40}$/', $id) && is_string($name) && $name !== '' && mb_strlen($name) <= 80
			&& $name === strip_tags($name) && is_int($cents) && $cents >= 1 && $cents <= 100000) {
			$out[$id] = array('name' => $name, 'price' => number_format($cents / 100, 2, '.', ''));
		}
	}
	return $out;
}

/** One way, cashier -> store: creates or updates simple products (name, price) linked by meta _yacayo_id. Never deletes nor touches stock. */
function yacayo_sync_products() {
	list($code, $r) = yacayo_call(array('op' => 'catalog', 'store' => YACAYO_STORE));
	$items = $code === 200 ? yacayo_catalog_items($r) : null;
	if ($items === null) {
		return null;
	}
	$done = array('created' => 0, 'updated' => 0);
	foreach ($items as $id => $it) {
		$found = wc_get_products(array('limit' => 1, 'status' => 'any', 'meta_key' => '_yacayo_id', 'meta_value' => $id));
		$product = $found ? $found[0] : new WC_Product_Simple();
		$done[$found ? 'updated' : 'created']++;
		$product->set_name($it['name']);
		$product->set_regular_price($it['price']);
		$product->set_sale_price(''); // the cashier's price rules: an old sale price would keep selling at another amount
		if (!$found) {
			$product->set_status('publish');
			$product->update_meta_data('_yacayo_id', $id);
		}
		$product->save();
	}
	return $done;
}

add_action('admin_post_yacayo_sync', function () {
	if (!current_user_can('manage_woocommerce') || !check_admin_referer('yacayo_sync', 'yacayo_nonce')) {
		wp_die('No autorizado', '', array('response' => 403));
	}
	$r = yacayo_sync_products();
	$msg = $r === null ? 'No se pudo leer el catálogo de la caja; revisa la URL y el secreto.'
		: sprintf('Productos sincronizados: %d nuevos, %d actualizados.', $r['created'], $r['updated']);
	set_transient('yacayo_sync_notice_' . get_current_user_id(), $msg, 60);
	wp_safe_redirect(admin_url('admin.php?page=wc-settings&tab=checkout&section=yacayo'));
	exit;
});

// Checkout and «pedido recibido» with the app's look (assets/checkout.css), only while this gateway is enabled.
function yacayo_styled_page() {
	return function_exists('is_checkout') && is_checkout() && (yacayo_settings()['enabled'] ?? '') === 'yes';
}
add_filter('body_class', function ($classes) {
	if (yacayo_styled_page()) {
		$classes[] = 'yacayo-checkout';
	}
	return $classes;
});
add_action('wp_enqueue_scripts', function () {
	if (yacayo_styled_page()) {
		wp_enqueue_style('yacayo-checkout', plugins_url('assets/checkout.css', __FILE__), array(), (string) filemtime(__DIR__ . '/assets/checkout.css'));
	}
}, 100);

// Thank-you page: confirms server-side on every load; while pending, links the QR page and refreshes itself.
add_action('woocommerce_thankyou_yacayo', 'yacayo_thankyou');
function yacayo_thankyou($order_id) {
	$order = wc_get_order($order_id);
	$status = yacayo_sync($order); // completes on a fresh instance: $order itself may still read unpaid
	if ($status === 'paid' || $order->is_paid()) {
		echo '<p><strong>Pago confirmado.</strong></p>';
		return;
	}
	if ($status === 'expired') {
		echo '<p>El QR venció. Si ya pagaste, no vuelvas a pagar; contacta a la tienda para revisar tu pago.</p>';
		return;
	}
	if ($status === 'mismatch') { // no refresh: it will not fix itself
		echo '<p><strong>Recibimos tu pago, pero el total del pedido cambió después del cobro.</strong> Contacta a la tienda para resolverlo; no vuelvas a pagar.</p>';
		return;
	}
	if ($status === 'review') {
		echo '<p><strong>Recibimos un pago de este pedido que requiere revisión.</strong> No vuelvas a pagar; contacta a la tienda para resolverlo.</p>';
		return;
	}
	if ($status === 'applying') {
		echo '<p><strong>Recibimos tu pago.</strong> Estamos confirmando el pedido; esta página se actualiza sola. No vuelvas a pagar.</p>'
			. '<meta http-equiv="refresh" content="10">';
		return;
	}
	if ($status === null) {
		echo '<p><strong>No pudimos consultar el pago.</strong> Estamos reintentando; si ya pagaste, no vuelvas a pagar.</p>'
			. '<meta http-equiv="refresh" content="10">';
		return;
	}
	$url = rtrim(yacayo_settings()['api_base'] ?? '', '/') . $order->get_meta('_yacayo_pay_path');
	echo '<p><a class="button" target="_blank" rel="noopener" href="' . esc_url($url) . '">Pagar con CoDi</a></p>'
		. '<p>Esta página se actualiza sola. El pedido se marca pagado solo cuando el servidor confirma el pago.</p>'
		. '<meta http-equiv="refresh" content="10">';
}

// Backup for customers who close the tab: hourly signed sync of recent pending orders (capped).
register_activation_hook(__FILE__, function () {
	if (!wp_next_scheduled('yacayo_sync_pending')) {
		wp_schedule_event(time(), 'hourly', 'yacayo_sync_pending');
	}
});
register_deactivation_hook(__FILE__, function () {
	wp_clear_scheduled_hook('yacayo_sync_pending');
});
add_action('yacayo_sync_pending', function () {
	// cancelled/failed too: WooCommerce auto-cancels unpaid checkout orders after «hold stock» minutes (60 by default),
	// and payment_complete() accepts those statuses, so a payment made before the cancel is still recorded.
	$orders = wc_get_orders(array('payment_method' => 'yacayo', 'status' => array('pending', 'cancelled', 'failed'),
		'date_created' => '>' . (time() - 3 * HOUR_IN_SECONDS), 'limit' => 20));
	foreach ($orders as $order) {
		yacayo_sync($order);
		sleep(1); // ponytail: stays under the backend's 2 req/s, shared with the cashier's polling
	}
});
