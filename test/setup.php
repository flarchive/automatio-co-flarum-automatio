<?php

// A second member without the permission: php test/setup.php <mysqli host> <port> <database>
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$db = new mysqli($argv[1], 'root', '', $argv[3], (int) $argv[2]);
$password = password_hash('Test-password-1', PASSWORD_BCRYPT);
$db->query("INSERT INTO users (username, email, is_email_confirmed, password, joined_at) VALUES ('reader', 'reader@example.com', 1, '$password', NOW())");
echo "ready\n";
