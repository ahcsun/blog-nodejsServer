module.exports = {
  environment: 'dev',
  database: {
    dbName: 'blog',
    host: '101.201.37.50',
    port: 3306,
    user: 'root',
    password: 'Lemontree521.//0'
  },
  security: {
    secretKey: "secretKey",
    // 过期时间 1小时
    expiresIn: 60 * 60
  }
}
