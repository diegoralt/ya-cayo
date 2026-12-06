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
// FakeOrder's statics are the database; an instance is a snapshot taken when it was read. Like WooCommerce, each request
// (one per connection here) keeps a runtime cache: wc_get_order() returns the copy it read before unless it is flushed.
class FakeOrder {
	public static $paid = false, $completions = 0, $total = '30.00';
	private $paid_seen, $total_seen;
	public function __construct() { $this->paid_seen = self::$paid; $this->total_seen = self::$total; }
	public function is_paid() { return $this->paid_seen; }
	public function get_total() { return $this->total_seen; }
	public function get_currency() { return 'MXN'; }
	public function payment_complete($tx) { self::$completions++; self::$paid = $this->paid_seen = true; }
}
$CACHE = array();
function wc_get_order($id) {
	global $CACHE, $wpdb;
	return $CACHE[$wpdb->conn][$id] ??= new FakeOrder();
}
function wp_cache_flush_runtime() {
	global $CACHE, $wpdb;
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
echo "php plugin: ok\n";
