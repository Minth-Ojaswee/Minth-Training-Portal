import { createPool } from "mysql2/promise";

const host = process.env.MYSQL_HOST;

export const pool = createPool({
  host,
  port: Number(process.env.MYSQL_PORT),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  allowPublicKeyRetrieval: host === "127.0.0.1",
});