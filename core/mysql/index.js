const { dbName, host, port, user, password, sync } = require("@config").database;
const SequelizeManager = require('./Sequelize.js');
const { isProd } = require("@lib/env.js");
const { chalkINFO, chalkSUCCESS, chalkERROR, chalkWARN} = require("@lib/chalkTip.js");

const msg = (flag) => `连接${host}:${port}服务器的${dbName}数据库${flag ? "成功" : "失败"}!`;

const exclude = ["updated_at", "deleted_at", "created_at"];

const sqManager = new SequelizeManager(isProd ? dbName : null, user, password, {
  dialect: "mysql",
  host,
  port,
  logging: false,
  timezone: "+08:00",// 设置为东八区时间
  pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
  },
  hooks: {
      afterConnect: async (connection) => {
       // 每个新连接都会自动执行 USE
       // sqManager.isExitFirstUseDb && connection.query(`USE ${dbName}`); //此场景为创建一个null数据库的mysql连接后，查询到有数据库但是不关闭连接squelisze，而是直接使用。
      }
  },
  define: {
    paranoid: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    underscored: true, // 把驼峰命名转换为下划线
    defaultScope: {
      attributes: {
        exclude,
      },
    },
    scopes: {
      deleted([i,len]) {
        return {
          attributes: {
              exclude: exclude.slice(i,len),
          },
        }
      }
    },
  },
});

const checkContentSquelize = async ()=>{
   try {                                                 
      const [databases] = await sqManager.sequelize.query(`SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?`, {replacements: [ dbName ]});// 参数化查询防止 SQL 注入
      //判断当前数据库是否存在
      if (databases.length) {
        // 两种方式使用数据库：1、用hooks 钩子函数每次查询 query USE,2、调用reconnect函数重新连接,第一种方式比较麻烦需要后续的所有实例操作都需要原生查询方式query(sq语句)，比如删除主外键都不能用 squelize queryInterface
        await sqManager.reconnect(dbName);
        // await sqManager.sequelize.query(`USE ${dbName}`);
        // sqManager.isExitFirstUseDb = true;
        if (sync && sync.trim() !== '') {
           // 数据库校正
            await sqManager.initDb(sync);
        }
        return;
      }
      chalkWARN(`${dbName}数据库不存在，开始新建${dbName}数据库！`);
      await sqManager.sequelize.query( `CREATE DATABASE ${dbName} CHARACTER SET = 'utf8mb4';`,{ logging: false });
      chalkSUCCESS(`新建${dbName}数据库成功！`);
      await sqManager.reconnect(dbName);
      await sqManager.initDb('force');
   } catch (error) {
        chalkERROR(msg(false));
        sqManager.sequelize.close();
        throw new Error(error.message);
   }
}

const connectMysql = () => {
 return new Promise( async (resolve, reject) => {
    /** 连接数据库 */
    chalkINFO(`开始连接${host}:${port}服务器的mysql数据库${dbName}...`);
    // 检查连接databases
    !isProd && await checkContentSquelize();
    // 验证连接是否成功
    sqManager.sequelize.authenticate().then(()=>{
    //这个回调函数任务执行优先级低于promise任务，可能是 setImmediate 或者 setTimeout，用resolve解决异步问题
    chalkSUCCESS(msg(true));
    resolve(msg(true))
    }).catch(err => {
      chalkERROR(msg(false));
      reject(`Unable to connect to the database:${err.message}`);
      sqManager.sequelize.close();
    });
  })
};

module.exports = {
  sqManager,
  connectMysql
};
