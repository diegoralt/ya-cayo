<?php
// Load the plugin test harness
ob_start();
require __DIR__ . '/plugin-test.php';
ob_end_clean();

// Reset the environment
$reset();

// Initialize the results array
$results = [];

// Read the JSON array from STDIN
$input = stream_get_contents(STDIN);
if (!is_array($input = json_decode($input, true))) {
    fwrite(STDERR, 'Invalid input: not a JSON array');
    exit(1);
}

// Process each response
$before = FakeOrder::$completions;
foreach ($input as $response) {
    // Set the remote response
    $GLOBALS['REMOTE'] = array('code' => $response['code'], 'body' => json_encode($response['body']));

    // Sync the order and get the status
    $status = yacayo_sync(wc_get_order_fresh());

    // Get the thank you HTML
    $html = thankyou_html();

    // Append the result to the results array
    $results[] = array(
        'status' => $status,
        'html' => $html,
        'paid' => FakeOrder::$paid,
        'completions' => FakeOrder::$completions - $before
    );
}

// Output the results as JSON
echo json_encode($results);
