<?php
// Runs without WordPress (WP hooks stubbed): the plugin's signature must reproduce the shared vector that
// backend/tests/test_store.py verifies with the backend's own verify(), and totals must become exact cents.
define('ABSPATH', '/');
define('DB_NAME', 'wordpress');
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
class FakeOrder {
	public static $paid = false, $completions = 0, $total = '30.00';
	public function is_paid() { return self::$paid; }
	public function get_total() { return self::$total; }
	public function get_currency() { return 'MXN'; }
	public function payment_complete($tx) { self::$completions++; self::$paid = true; }
}
function wc_get_order($id) { return new FakeOrder(); } // a fresh read of the shared state, like a new request
$LOCK = 'yacayo_' . substr(md5('wordpresswp_'), 0, 12) . '_123';
$a = new FakeDb('A');
$b = new FakeDb('B');
$wpdb = $a;
check(yacayo_complete(123, $p, 'T1') === true, 'first sync completes');
check(yacayo_complete(123, $p, 'T1') === false, 'second sync (fresh read: already paid) does not');
check(FakeOrder::$completions === 1 && !FakeDb::$owners, 'one completion, lock released');
// Concurrent: B tries while A holds the lock (A has not read the order yet). B must not enter nor free A's lock.
FakeOrder::$paid = false;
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
FakeOrder::$paid = false;
FakeDb::$owners[$LOCK] = 'dead';
check(yacayo_complete(123, $p, 'T1') === false && FakeOrder::$completions === 2, 'a held lock defers to its owner');
unset(FakeDb::$owners[$LOCK]); // the dead connection closed
check(yacayo_complete(123, $p, 'T1') === true && FakeOrder::$completions === 3, 'the next sync completes it');
FakeOrder::$paid = false;
FakeOrder::$total = '25.00';
check(yacayo_complete(123, $p, 'T1') === false, 'the order total changed meanwhile: not completed');
echo "php plugin: ok\n";
