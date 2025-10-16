<?php
session_start();
require 'data.php';

if (!isset($_SESSION['user'])) {
    header("Location: login.php");
    exit;
}

$user = $_SESSION['user'];
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <header>
        <h1>Dashboard</h1>
        <a href="logout.php">Logout</a>
    </header>

    <main class="dashboard-container">
        <?php if ($user['username'] === 'adminxxx'): ?>
            <div class="welcome">
                <h2>Selamat Datang, Admin!</h2>
                <p>Berikut data seluruh pengguna:</p>
            </div>

            <table>
                <tr>
                    <th>Nama</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Gender</th>
                    <th>Fakultas</th>
                    <th>Angkatan</th>
                </tr>
                <?php foreach ($users as $u): ?>
                    <tr>
                        <td><?= $u['name']; ?></td>
                        <td><?= $u['username']; ?></td>
                        <td><?= $u['email']; ?></td>
                        <td><?= $u['gender'] ?? '-'; ?></td>
                        <td><?= $u['faculty'] ?? '-'; ?></td>
                        <td><?= $u['batch'] ?? '-'; ?></td>
                    </tr>
                <?php endforeach; ?>
            </table>
        <?php else: ?>
            <div class="welcome">
                <h2>Selamat Datang, <?= $user['name']; ?>!</h2>
            </div>

            <div class="user-card">
                <p><b>Email:</b> <?= $user['email']; ?></p>
                <p><b>Gender:</b> <?= $user['gender'] ?? '-'; ?></p>
                <p><b>Fakultas:</b> <?= $user['faculty'] ?? '-'; ?></p>
                <p><b>Angkatan:</b> <?= $user['batch'] ?? '-'; ?></p>
            </div>
        <?php endif; ?>
    </main>
</body>
</html>
