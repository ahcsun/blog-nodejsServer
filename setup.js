console.time(`项目启动成功！耗时：`);
require("module-alias/register");
const { getIpAddress } = require("@lib/utils");
const { sqManager, connectMysql } = require("@core/mysql");
const { chalkINFO, chalkERROR } = require("@lib/chalkTip.js");

module.exports = (async ({ dbName, host }) => {
  await Promise.all([
      connectMysql(), // 连接mysql
  ]);
  const { NODE_APP_PORT, NODE_APP_NAME, NODE_ENV } = process.env;
  //tip：如果在Promise微任务队列中(await之后)执行process.nextTick任务则会等其他promise任务执行完成之后最后再自己独立的nextTick队列中执行，否则优先于Promise任务执行。
  //如果把以下代码放到promise队列中就会导致所有引入的程序中所有的process.nextTick任务队列在promise队列清空之后执行，可能会引发无法察觉的意外错误，比如express().listen就是一个process.nextTick
  //等待app.js所有同步代码和微任务（process.nextTick<<promise）队列执行完成。 其他任务继续务异步执行 await Promise.resolve(require("./app.js")); 会导致添加到promise任务队列中而引发以上意外行为
  const app = await new Promise(resolve => process.nextTick(()=>resolve(require("./app.js")))); 
  //初始化数据库建立表的依赖关系
  sqManager.initDb('load');
  // 初始化种子数据（角色、权限、角色权限关联）
  const { initSeedData } = require("@core/init-data");
  await initSeedData();
  // 打印工程信息
  chalkINFO(`监听端口: ${NODE_APP_PORT}`);
  chalkINFO(`项目名称: ${NODE_APP_NAME}`);
  chalkINFO(`项目环境: ${NODE_ENV}`);
  chalkINFO(`mysql数据库: ${dbName}`);
  chalkINFO(`mysql host: ${host}`);
  getIpAddress().forEach((address) => {
    chalkINFO(`http://${address}:${NODE_APP_PORT}/`);
  });
  console.timeEnd(`项目启动成功！耗时：`);
  return app;
})(require("@config").database).catch((err) => {
  chalkERROR(`项目启动失败！`, err);
});