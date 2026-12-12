/**
 * PM2 生产配置示例
 *
 * 使用方法：
 * 1. 复制为 ecosystem.config.js
 * 2. 把所有 change-me 改成真实值
 * 3. pm2 start ecosystem.config.js
 *
 * 注意：后端代码不会自动读取 .env 文件，必须通过这里的 env 或系统环境变量传入。
 */
module.exports = {
  apps: [
    {
      name: "blog-server",
      script: "setup.js",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "prod",
        NODE_APP_PORT: 5000,

        // 数据库：换成第 3 步创建的数据库账号
        DB_HOST: "127.0.0.1",
        DB_PORT: 3306,
        DB_NAME: "blog",
        DB_USER: "blog_user",
        DB_PASSWORD: "change-me-db-password",

        // 随机长字符串：openssl rand -hex 32
        JWT_SECRET: "change-me-jwt-secret",
        JWT_EXPIRES_IN: 3600,

        // 必须和 Nuxt 的 NUXT_INTERNAL_TOKEN 完全一致
        INTERNAL_API_TOKEN: "change-me-internal-token",

        // 七牛云：换成你自己的密钥，旧密钥要作废
        QINIU_ACCESS_KEY: "change-me-qiniu-ak",
        QINIU_SECRET_KEY: "change-me-qiniu-sk",
        QINIU_BUCKET: "your-bucket",
        QINIU_DOMAIN: "https://your-qiniu-domain.com",
        QINIU_ZONE: "Zone_z0",
      },
    },
  ],
};
