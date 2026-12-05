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
echo "php plugin: ok\n";
