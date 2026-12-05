<?php
// Runs without WordPress (WP hooks stubbed): the plugin's signature must reproduce the shared vector that
// backend/tests/test_store.py verifies with the backend's own verify(), and totals must become exact cents.
define('ABSPATH', '/');
function add_action(...$a) {}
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
$p = array('store' => 'wc', 'order' => '123', 'totalCents' => 3000, 'currency' => 'MXN');
check(!yacayo_matches(array_merge($p, array('amountCents' => 1)), $p), 'a $0.01 answer never matches a $30 order');
check(!yacayo_matches(array_merge($p, array('order' => '124', 'amountCents' => 3000)), $p), 'another order');
check(yacayo_matches(array_merge($p, array('amountCents' => 3000)), $p), 'same order and total');

// yacayo_complete: two syncs that both saw the order unpaid and got the same confirmed answer complete it once.
$OPTIONS = array();
function add_option($k, $v) { global $OPTIONS; if (array_key_exists($k, $OPTIONS)) { return false; } $OPTIONS[$k] = $v; return true; }
function get_option($k, $d = false) { global $OPTIONS; return $OPTIONS[$k] ?? $d; }
function delete_option($k) { global $OPTIONS; unset($OPTIONS[$k]); return true; }
class FakeOrder {
	public static $paid = false, $completions = 0, $total = '30.00';
	public function is_paid() { return self::$paid; }
	public function get_total() { return self::$total; }
	public function get_currency() { return 'MXN'; }
	public function payment_complete($tx) { self::$completions++; self::$paid = true; }
}
function wc_get_order($id) { return new FakeOrder(); } // a fresh read of the shared state, like a new request
check(yacayo_complete(123, $p, 'T1') === true, 'first sync completes');
check(yacayo_complete(123, $p, 'T1') === false, 'second sync (stale view) does not');
check(FakeOrder::$completions === 1 && !array_key_exists('yacayo_lock_123', $OPTIONS), 'one completion, lock released');
FakeOrder::$paid = false;
$OPTIONS['yacayo_lock_123'] = time();
check(yacayo_complete(123, $p, 'T1') === false && FakeOrder::$completions === 1, 'a held lock defers to its owner');
$OPTIONS['yacayo_lock_123'] = time() - 61;
check(yacayo_complete(123, $p, 'T1') === true && FakeOrder::$completions === 2, 'a stale lock is recovered');
FakeOrder::$paid = false;
FakeOrder::$total = '25.00';
check(yacayo_complete(123, $p, 'T1') === false, 'the order total changed meanwhile: not completed');
echo "php plugin: ok\n";
