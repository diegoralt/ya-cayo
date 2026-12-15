<?php
// Runs without WordPress (WP hooks stubbed): the plugin's signature must reproduce the shared vector that
// backend/tests/test_store.py verifies with the backend's own verify(), and totals must become exact cents.
define('ABSPATH', '/');
define('DB_NAME', 'wordpress');
function add_action(...$a) { $GLOBALS['ACTIONS'][$a[0]] = $a[1]; }
function add_filter(...$a) {}
function register_activation_hook(...$a) {}
function register_deactivation_hook(...$a) {}
require __DIR__ . '/../ya-cayo-woocommerce/ya-cayo-woocommerce.php';

function check($ok, $what) {
	if (!$ok) {
		fwrite(STDERR, "FAIL: $what\n");
		exit(1);
	}
}
$v = json_decode(file_get_contents(__DIR__ . '/vector.json'), true);
check(yacayo_sign('whsec_' . $v['key'], $v['id'], (string) $v['ts'], $v['body']) === $v['signature'], 'signature vector');
foreach (array('30.00' => 3000, '19.99' => 1999, '0.01' => 1, '50' => 5000, '0.29' => 29) as $total => $cents) {
	check(yacayo_cents($total) === $cents, "cents of $total");
}
$p = array('store' => 'wc', 'order' => '123', 'orderKey' => 'wc_order_A123', 'totalCents' => 3000, 'currency' => 'MXN');
check(!yacayo_matches(array_merge($p, array('amountCents' => 1)), $p), 'a $0.01 answer never matches a $30 order');
check(!yacayo_matches(array_merge($p, array('order' => '124', 'amountCents' => 3000)), $p), 'another order');
check(yacayo_matches(array_merge($p, array('amountCents' => 3000)), $p), 'same order and total');
check(!yacayo_matches(array_merge($p, array('amountCents' => 3000, 'orderKey' => 'wc_order_B123')), $p),
	'same id and total but another order key (reinstalled store): never matches');
check(!yacayo_matches(array_merge($p, array('amountCents' => 3000)), array_merge($p, array('orderKey' => ''))),
	'an order without a key never matches');

// yacayo_complete: two syncs that both saw the order unpaid and got the same confirmed answer complete it once.
// FakeDb models MySQL named locks: GET_LOCK(name, 0) fails while another connection owns the name; RELEASE_LOCK only
// frees a lock this connection owns (MySQL returns 0 otherwise); a dead connection's locks are freed by the server.
class FakeDb {
	public static $owners = array();
	public $conn, $prefix = 'wp_';
	public $on_lock = null; // runs right after this connection gets a lock (to interleave another request)
	public function __construct($conn) { $this->conn = $conn; }
	public function prepare($sql, $arg) { return array($sql, $arg); }
	public function get_var($q) {
		list($sql, $name) = $q;
		if (strpos($sql, 'GET_LOCK') !== false) {
			if (isset(self::$owners[$name]) && self::$owners[$name] !== $this->conn) {
				return '0';
			}
			self::$owners[$name] = $this->conn;
			if ($this->on_lock) { $f = $this->on_lock; $this->on_lock = null; $f(); }
			return '1';
		}
		if ((self::$owners[$name] ?? null) !== $this->conn) {
			return '0';
		}
		unset(self::$owners[$name]);
		return '1';
	}
}
// FakeOrder's statics are the database; an instance is a snapshot taken when it was read. Like WooCommerce, each request
// (one per connection here) keeps a runtime cache: wc_get_order() returns the copy it read before unless it is flushed.
class FakeOrder {
	// $tx: the transaction id payment_complete() stores; WooCommerce keeps it if the order is cancelled afterwards.
	public static $paid = false, $completions = 0, $total = '30.00', $tx = '', $complete_ok = true, $persist = true;
	public static $key = 'wc_order_A123', $method = 'yacayo';
	private $paid_seen, $total_seen, $tx_seen, $key_seen, $method_seen;
	public function __construct() { $this->paid_seen = self::$paid; $this->total_seen = self::$total; $this->tx_seen = self::$tx; $this->key_seen = self::$key; $this->method_seen = self::$method; }
	public function is_paid() { return $this->paid_seen; }
	public function get_total() { return $this->total_seen; }
	public function get_currency() { return 'MXN'; }
	public function get_transaction_id() { return $this->tx_seen; }
	public function get_id() { return 123; }
	public function get_payment_method() { return $this->method_seen; }
	public function get_order_key() { return $this->key_seen; }
	public function get_meta($k) { return $k === '_yacayo_pay_path' ? '/pay/x' : ''; }
	public function payment_complete($tx) {
		if (!self::$complete_ok) { return false; }
		self::$completions++; $this->paid_seen = true; $this->tx_seen = $tx;
		if (self::$persist) { self::$paid = true; self::$tx = $tx; } // false: WooCommerce swallowed a save() error
		return true;
	}
}
$CACHE = array();
function wc_get_order($id) {
	global $CACHE, $wpdb;
	return $CACHE[$wpdb->conn][$id] ??= new FakeOrder();
}
$FLUSH_OK = true;
function wp_cache_flush_runtime() {
	global $CACHE, $wpdb, $FLUSH_OK;
	if (!$FLUSH_OK) { return false; } // an object cache that cannot flush: the cached copy stays
	unset($CACHE[$wpdb->conn]);
	return true;
}
$LOCK = 'yacayo_' . substr(md5('wordpresswp_'), 0, 12) . '_123';
$a = new FakeDb('A');
$b = new FakeDb('B');
$wpdb = $a;
check(yacayo_complete(123, $p, 'T1') === true, 'first sync completes');
check(yacayo_complete(123, $p, 'T1') === false, 'second sync (fresh read: already paid) does not');
check(FakeOrder::$completions === 1 && !FakeDb::$owners, 'one completion, lock released');
// Concurrent: B tries while A holds the lock (A has not read the order yet). B must not enter nor free A's lock.
FakeOrder::$paid = false; FakeOrder::$tx = '';
$b_result = null;
$a->on_lock = function () use ($b, &$b_result, $p) {
	global $wpdb;
	$wpdb = $b;
	$b_result = yacayo_complete(123, $p, 'T1');
	check(FakeDb::$owners === array($GLOBALS['LOCK'] => 'A'), 'B never frees the lock A owns');
	$wpdb = $GLOBALS['a'];
};
check(yacayo_complete(123, $p, 'T1') === true && $b_result === false, 'A completes, B defers to the owner');
check(FakeOrder::$completions === 2 && !FakeDb::$owners, 'exactly one completion for the race, lock released');
// A request that died holding the lock: MySQL frees it with its connection, so the next sync proceeds.
FakeOrder::$paid = false; FakeOrder::$tx = '';
FakeDb::$owners[$LOCK] = 'dead';
check(yacayo_complete(123, $p, 'T1') === false && FakeOrder::$completions === 2, 'a held lock defers to its owner');
unset(FakeDb::$owners[$LOCK]); // the dead connection closed
check(yacayo_complete(123, $p, 'T1') === true && FakeOrder::$completions === 3, 'the next sync completes it');
FakeOrder::$paid = false; FakeOrder::$tx = '';
FakeOrder::$total = '25.00';
check(yacayo_complete(123, $p, 'T1') === false, 'the order total changed meanwhile: not completed');
// Regression (Codex review of aa3481e): the request cached the order at $30 before asking AWS; meanwhile the total
// became $40. The read inside the lock must see $40, not the cached $30.
FakeOrder::$total = '30.00';
$CACHE = array();
$wpdb = $a;
wc_get_order(123); // the sync's own read before calling the backend
FakeOrder::$total = '40.00'; // another request edits the order
check(yacayo_complete(123, $p, 'T1') === false && !FakeOrder::$paid, 'a stale cached $30 never completes a $40 order');
// Two requests both cached the order unpaid before the lock: only the first completes it.
FakeOrder::$total = '30.00';
$CACHE = array();
$wpdb = $a; wc_get_order(123);
$wpdb = $b; wc_get_order(123);
$before = FakeOrder::$completions;
$wpdb = $a; $first = yacayo_complete(123, $p, 'T1');
$wpdb = $b; $second = yacayo_complete(123, $p, 'T1');
check($first === true && $second === false && FakeOrder::$completions === $before + 1,
	'two requests with a cached unpaid order complete it once');

// Regression (Codex review of 3f044af, issue #22): an order paid and then cancelled is not paid any more for
// is_paid(), but it keeps the transaction id: the same confirmed payment must not reopen it. One never paid still completes.
FakeOrder::$paid = false; FakeOrder::$tx = 'T1';
$wpdb = $a; $CACHE = array(); $before = FakeOrder::$completions;
check(yacayo_complete(123, $p, 'T1') === false && FakeOrder::$completions === $before, 'paid then cancelled: not completed again');
FakeOrder::$tx = '';
check(yacayo_complete(123, $p, 'T1') === true && FakeOrder::$completions === $before + 1, 'cancelled and never paid: the late payment is recorded');

// Regression (issue #23): yacayo_sync and the thank-you page report «paid» only if the stored order shows it.
// A fake backend answer that matches the order; the stubs below stand in for WordPress' HTTP and option functions.
$API_BASE = 'https://x.test'; $CALLS = 0;
function get_option($k, $d = null) { global $API_BASE; return array('api_base' => $API_BASE, 'secret' => 'whsec_' . base64_encode('k'), 'enabled' => $GLOBALS['ENABLED'] ?? 'no'); }
function wp_json_encode($v) { return json_encode($v); }
function wp_generate_uuid4() { return 'u'; }
function is_wp_error($r) { return false; }
function wp_remote_post($url, $args) {
	$GLOBALS['CALLS']++;
	if (isset($GLOBALS['REMOTE'])) {
		$remote = $GLOBALS['REMOTE'];
		if (is_string($remote) && $remote === 'error') {
			return array('code' => 0, 'body' => '');
		}
		return array('code' => $remote['code'], 'body' => $remote['body']);
	}
	return array('code' => 200, 'body' => json_encode(array('status' => 'paid', 'transactionId' => 'T1', 'store' => 'wc', 'order' => '123',
		'orderKey' => 'wc_order_A123', 'amountCents' => 3000, 'currency' => 'MXN')));
}
function wp_remote_retrieve_body($r) { return $r['body']; }
function wp_remote_retrieve_response_code($r) { return $r['code']; }
function wc_get_order_fresh() { global $CACHE, $wpdb; $CACHE = array(); return wc_get_order(123); }
function esc_url($u) { return $u; }
function thankyou_html() { ob_start(); yacayo_thankyou(123); return ob_get_clean(); }
$reset = function () { global $wpdb, $a, $CACHE, $FLUSH_OK, $API_BASE; $API_BASE = 'https://x.test'; FakeOrder::$key = 'wc_order_A123'; FakeOrder::$method = 'yacayo'; FakeOrder::$paid = false; FakeOrder::$tx = ''; FakeOrder::$total = '30.00';
	FakeOrder::$complete_ok = true; FakeOrder::$persist = true; $FLUSH_OK = true; $wpdb = $a; $CACHE = array(); };
$reset();
check(yacayo_sync(wc_get_order_fresh()) === 'paid' && FakeOrder::$paid, 'sync: confirmed payment is applied and reported');
$reset(); $GLOBALS['FLUSH_OK'] = false; $o = wc_get_order_fresh();
check(yacayo_sync($o) === 'applying' && !FakeOrder::$paid, 'sync: the cache cannot flush: not applied, not reported as paid');
$html = thankyou_html();
check(strpos($html, 'Pago confirmado') === false && strpos($html, 'refresh') !== false, 'thank-you: transient failure keeps polling and does not say «Pago confirmado»');
$reset(); FakeOrder::$complete_ok = false;
check(yacayo_sync(wc_get_order_fresh()) === 'applying' && strpos(thankyou_html(), 'Pago confirmado') === false, 'sync: payment_complete() returned false: not reported as paid');
$reset(); FakeOrder::$persist = false; // payment_complete() returns true but nothing was saved (Codex, pre-push of f04bb5d)
check(yacayo_sync(wc_get_order_fresh()) === 'applying' && strpos(thankyou_html(), 'Pago confirmado') === false, 'sync: a true from payment_complete() that was not persisted is not reported as paid');
$reset(); $o = wc_get_order_fresh(); FakeOrder::$total = '40.00'; // the total changed after the charge was matched
check(yacayo_sync($o) === 'mismatch' && !FakeOrder::$paid, 'sync: total changed meanwhile: mismatch, not paid');
$reset(); $o = wc_get_order_fresh(); FakeOrder::$total = '40.00';
$html = thankyou_html();
check(strpos($html, 'Pago confirmado') === false && strpos($html, 'cambió') !== false && strpos($html, 'refresh') === false,
	'thank-you: total changed shows the discrepancy, does not confirm and stops refreshing');
$reset(); FakeOrder::$tx = 'T1'; // paid, then cancelled by the shop: confirmed page, no second completion
$before = FakeOrder::$completions;
check(yacayo_sync(wc_get_order_fresh()) === 'paid' && FakeOrder::$completions === $before, 'sync: paid then cancelled is reported paid and left alone');
$reset();
check(strpos(thankyou_html(), 'Pago confirmado') !== false && FakeOrder::$paid, 'thank-you: success says «Pago confirmado»');
function remote($arr) {
	$GLOBALS['REMOTE'] = array('code' => 200, 'body' => json_encode($arr));
}

$base = array('store' => 'wc', 'order' => '123', 'orderKey' => 'wc_order_A123', 'amountCents' => 3000, 'currency' => 'MXN', 'payPath' => '/pay/x');

// Case a
$reset();
remote(array_merge($base, array('status' => 'pending', 'review' => true)));
$sync = yacayo_sync(wc_get_order_fresh());
check($sync === 'review', 'Case a: sync should be review');
check(strpos(thankyou_html(), 'requiere revisión') !== false, 'Case a: HTML must contain "requiere revisión"');
check(strpos(thankyou_html(), 'Pagar con CoDi') === false, 'Case a: HTML must NOT contain "Pagar con CoDi"');
check(strpos(thankyou_html(), 'refresh') === false, 'Case a: HTML must NOT contain "refresh"');
check(FakeOrder::$paid === false, 'Case a: FakeOrder::$paid should be false');

// Case b
$reset();
remote(array_merge($base, array('status' => 'expired', 'review' => true)));
$sync = yacayo_sync(wc_get_order_fresh());
check($sync === 'review', 'Case b: sync should be review');
check(strpos(thankyou_html(), 'venció sin pago') === false, 'Case b: HTML must NOT contain "venció sin pago"');

// Case c
$reset();
remote(array_merge($base, array('status' => 'paid', 'transactionId' => 'T1', 'review' => true)));
$sync = yacayo_sync(wc_get_order_fresh());
check($sync === 'paid', 'Case c: sync should be paid');
check(FakeOrder::$paid === true, 'Case c: FakeOrder::$paid should be true');
check(strpos(thankyou_html(), 'Pago confirmado') !== false, 'Case c: HTML must contain "Pago confirmado"');

// Case d
$reset();
remote(array_merge($base, array('status' => 'pending', 'review' => false)));
$sync = yacayo_sync(wc_get_order_fresh());
check($sync === 'pending', 'Case d: sync should be pending');
check(strpos(thankyou_html(), 'Pagar con CoDi') !== false, 'Case d: HTML must contain "Pagar con CoDi"');

// Case e
$reset();
$GLOBALS['REMOTE'] = 'error';
$sync = yacayo_sync(wc_get_order_fresh());
check($sync === null, 'Case e: sync should be null');
check(strpos(thankyou_html(), 'No pudimos consultar') !== false, 'Case e: HTML must contain "No pudimos consultar"');
check(strpos(thankyou_html(), 'no vuelvas a pagar') !== false, 'Case e: HTML must contain "no vuelvas a pagar"');
check(strpos(thankyou_html(), 'Pagar con CoDi') === false, 'Case e: HTML must NOT contain "Pagar con CoDi"');
check(strpos(thankyou_html(), 'refresh') !== false, 'Case e: HTML must contain "refresh"');

// Case f
$reset();
remote(array_merge($base, array('orderKey' => 'wc_order_OTRA', 'status' => 'pending')));
$sync = yacayo_sync(wc_get_order_fresh());
check($sync === null, 'Case f: sync should be null');
check(strpos(thankyou_html(), 'Pagar con CoDi') === false, 'Case f: HTML must NOT contain "Pagar con CoDi"');

foreach ([0, 429, 500, 503] as $code) {
    $reset();
    $GLOBALS['REMOTE'] = ['code' => $code, 'body' => ''];
    $sync = yacayo_sync(wc_get_order_fresh());
    $html = thankyou_html();
    check(strpos($html, 'No pudimos consultar') !== false, 'Missing failure message');
    check(strpos($html, 'no vuelvas a pagar') !== false, 'Missing retry message');
    check(strpos($html, 'refresh') !== false, 'Missing refresh instruction');
    check(strpos($html, 'Pagar con CoDi') === false, 'Should not show payment button');
    check(!FakeOrder::$paid, 'Order should not be marked as paid');

    remote(array_merge($base, ['status' => 'paid', 'transactionId' => 'T1', 'review' => true]));
    $completions_before = FakeOrder::$completions;
    $sync = yacayo_sync(wc_get_order_fresh());
    check($sync === 'paid', 'Sync should return paid after recovery');
    $sync = yacayo_sync(wc_get_order_fresh());
    $html = thankyou_html();
    check(strpos($html, 'Pago confirmado') !== false, 'Missing success message');
    check(FakeOrder::$completions === $completions_before + 1, 'Completion count mismatch');
}

$reset();
remote(array_merge($base, ['status' => 'pending', 'review' => true, 'orderKey' => 'wc_order_DIFFERENT']));
$sync = yacayo_sync(wc_get_order_fresh());
$html = thankyou_html();
check(strpos($html, 'Pagar con CoDi') === false, 'Mismatch recovery: should not show CTA');
check(strpos($html, 'no vuelvas a pagar') !== false, 'Mismatch recovery: should show retry message');

remote(array_merge($base, ['status' => 'pending', 'review' => true]));
$sync = yacayo_sync(wc_get_order_fresh());
$sync = yacayo_sync(wc_get_order_fresh()); // Trigger review sync
$html = thankyou_html();
check(strpos($html, 'requiere revisión') !== false, 'Review sync failed');
check(!FakeOrder::$paid, 'Order should not be paid yet');
$GLOBALS['REMOTE'] = null;
// Audit fixes: plain-HTTP api_base never sends a request nor completes an order, even if the (unsigned) answer says paid.
$reset(); $API_BASE = 'http://x.test'; $CALLS = 0;
check(yacayo_sync(wc_get_order_fresh()) === null && $CALLS === 0 && !FakeOrder::$paid, 'http api_base: no request sent, nothing completed');
list($code, $r) = yacayo_call($p);
check($code === 0 && $r === null && $CALLS === 0, 'http api_base: yacayo_call does not send');
$reset(); $CALLS = 0;
check(yacayo_sync(wc_get_order_fresh()) === 'paid' && $CALLS === 1, 'https api_base still works');
// The order is replaced between the answer and the lock (same id, total and currency, another key / gateway): not completed.
foreach (array('key' => function () { FakeOrder::$key = 'wc_order_B123'; }, 'gateway' => function () { FakeOrder::$method = 'bacs'; }) as $what => $swap) {
	$reset(); $before = FakeOrder::$completions; $a->on_lock = $swap;
	check(yacayo_complete(123, $p, 'T1') === false && FakeOrder::$completions === $before && !FakeOrder::$paid, "another $what inside the lock: not completed");
	check(!FakeDb::$owners, "another $what: the lock is released");
}
$reset();
check(yacayo_complete(123, $p, 'T1') === true, 'same key and gateway: completes');
// Catalog sync (cashier -> store): validated, one way, linked by _yacayo_id; never trusts HTML, floats or out-of-range prices.
class WC_Product_Simple {
	public static $all = array();
	public $d = array();
	public function set_name($v) { $this->d['name'] = $v; }
	public function set_regular_price($v) { $this->d['price'] = $v; }
	public function set_sale_price($v) { $this->d['sale'] = $v; }
	public function set_status($v) { $this->d['status'] = $v; }
	public function update_meta_data($k, $v) { $this->d[$k] = $v; }
	public function save() { if (!in_array($this, self::$all, true)) { self::$all[] = $this; } }
}
function wc_get_products($a) { foreach (WC_Product_Simple::$all as $p) { if (($p->d['_yacayo_id'] ?? null) === $a['meta_value']) { return array($p); } } return array(); }
$good = array('id' => 'cafe', 'name' => 'Café', 'priceCents' => 3000);
$items = yacayo_catalog_items(array('items' => array($good, array('id' => 'x', 'name' => '<b>Hack</b>', 'priceCents' => 100),
	array('id' => 'y', 'name' => 'Float', 'priceCents' => 10.5), array('id' => 'z', 'name' => 'Neg', 'priceCents' => -1),
	array('id' => 'w', 'name' => 'Big', 'priceCents' => 100001), array('id' => 'Bad ID', 'name' => 'Id', 'priceCents' => 100), 'junk')));
check(array_keys($items) === array('cafe') && $items['cafe']['price'] === '30.00', 'catalog: only the valid item survives, price as 30.00');
check(yacayo_catalog_items(null) === null && yacayo_catalog_items(array('items' => 'x')) === null, 'catalog: no usable answer is null');
$reset(); $CALLS = 0;
remote(array('version' => 1, 'items' => array($good)));
check(yacayo_sync_products() === array('created' => 1, 'updated' => 0) && count(WC_Product_Simple::$all) === 1, 'sync creates the product');
WC_Product_Simple::$all[0]->d['sale'] = '20.00';
remote(array('version' => 2, 'items' => array(array('id' => 'cafe', 'name' => 'Café grande', 'priceCents' => 3500))));
check(yacayo_sync_products() === array('created' => 0, 'updated' => 1) && count(WC_Product_Simple::$all) === 1
	&& WC_Product_Simple::$all[0]->d['price'] === '35.00' && WC_Product_Simple::$all[0]->d['sale'] === '', 'sync updates by _yacayo_id and never duplicates');
$GLOBALS['REMOTE'] = array('code' => 401, 'body' => '{}');
check(yacayo_sync_products() === null && count(WC_Product_Simple::$all) === 1, 'a refused answer changes nothing');
$GLOBALS['REMOTE'] = null;
// The admin handler itself: without the capability or a valid nonce nothing is asked nor changed.
class Stop extends Exception {}
$CAN = true; $NONCE = true; $NOTICE = null;
function current_user_can($c) { return $c === 'manage_woocommerce' && $GLOBALS['CAN']; }
function check_admin_referer($action, $field) { return $action === 'yacayo_sync' && $field === 'yacayo_nonce' && $GLOBALS['NONCE']; }
function wp_die(...$a) { throw new Stop('die'); }
function get_current_user_id() { return 1; }
function set_transient($k, $v, $ttl) { $GLOBALS['NOTICE'] = $v; }
function admin_url($p) { return 'https://shop.test/wp-admin/' . $p; }
function wp_safe_redirect($u) { throw new Stop('redirect'); } // throws before the handler's exit
$run = function () { try { $GLOBALS['ACTIONS']['admin_post_yacayo_sync'](); } catch (Stop $e) { return $e->getMessage(); } return 'returned'; };
foreach (array('CAN', 'NONCE') as $flag) {
	$CAN = true; $NONCE = true; $$flag = false; $CALLS = 0; WC_Product_Simple::$all = array();
	check($run() === 'die' && $CALLS === 0 && !WC_Product_Simple::$all, "sync handler without $flag: nothing asked nor changed");
}
$CAN = true; $NONCE = true; $CALLS = 0; WC_Product_Simple::$all = array();
remote(array('version' => 1, 'items' => array($good)));
check($run() === 'redirect' && $CALLS === 1 && count(WC_Product_Simple::$all) === 1 && strpos($NOTICE, '1 nuevos') !== false, 'authorized sync handler runs the sync');
// The app's look only on the checkout and only with the gateway enabled.
$CHECKOUT = false; function is_checkout() { return $GLOBALS['CHECKOUT']; }
foreach (array(array(true, 'yes', true), array(true, 'no', false), array(false, 'yes', false)) as list($CHECKOUT, $ENABLED, $want)) {
	check(yacayo_styled_page() === $want, 'styled page: checkout=' . (int) $CHECKOUT . " enabled=$ENABLED");
}
echo "php plugin: ok\n";
