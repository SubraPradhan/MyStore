-- MyStore Database Schema
-- Run this once to set up your database:
--   mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS mystore;
USE mystore;

CREATE TABLE IF NOT EXISTS orders (
  id            VARCHAR(50)  PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL,
  phone         VARCHAR(15)  NOT NULL,
  address       TEXT         NOT NULL,
  city          VARCHAR(50)  NOT NULL,
  state         VARCHAR(50)  NOT NULL,
  pincode       VARCHAR(6)   NOT NULL,
  payment_method VARCHAR(10) NOT NULL,
  subtotal      DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax           DECIMAL(10,2) NOT NULL DEFAULT 0,
  shipping      DECIMAL(10,2) NOT NULL DEFAULT 0,
  total         DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email)
);

CREATE TABLE IF NOT EXISTS order_items (
  id         INT          PRIMARY KEY AUTO_INCREMENT,
  order_id   VARCHAR(50)  NOT NULL,
  product_id INT          NOT NULL,
  title      VARCHAR(255) NOT NULL,
  price      DECIMAL(10,2) NOT NULL,
  quantity   INT          NOT NULL DEFAULT 1,
  image      TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);
