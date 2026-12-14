USE financial_tracker;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE transactions;
TRUNCATE TABLE categories;
TRUNCATE TABLE wallets;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO users (id, name, email, password_hash) VALUES
  (1, 'Test', 'test@test.com', '$2y$10$4iRXqPCZkoHzDwycU7Mhzedvej.TIjMV6RILsEc5wzKT4SSPs3P7u');

INSERT INTO wallets (id, user_id, name, type, balance, color) VALUES
  (1, 1, 'Cash', 'tunai', 1000000.00, '#FF5733'),
  (2, 1, 'Bank Account', 'bank', 5000000.00, '#33FF57'),
  (3, 1, 'E-Wallet', 'ewallet', 2000000.00, '#3357FF');

INSERT INTO categories (id, user_id, name, type, color) VALUES
  (1, 1, 'Gaji', 'masuk', '#FFD700'),
  (2, 1, 'Makanan', 'keluar', '#FF4500'),
  (3, 1, 'Transportasi', 'keluar', '#1E90FF'),
  (4, 1, 'Hiburan', 'keluar', '#8A2BE2');

INSERT INTO transactions (id, user_id, wallet_id, category_id, amount, type, note, receipt_image, transaction_date) VALUES
  (1, 1, 1, 1, 5000000.00, 'masuk', 'Gaji bulan ini', NULL, '2026-06-01 09:00:00'),
  (2, 1, 2, 2, 150000.00, 'keluar', 'Makan siang', NULL, '2026-06-02 12:30:00'),
  (3, 1, 3, 3, 50000.00, 'keluar', 'Transportasi ke kantor', NULL, '2026-07-03 08:15:00'),
  (4, 1, 1, 4, 200000.00, 'keluar', 'Nonton bioskop', NULL, '2026-08-04 20:00:00');


