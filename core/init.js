const express = require('express');
const requireDirectory = require('./util/drectory');
const resHander = require("@middlewares/response");
const catchError = require('@middlewares/exception');

class InitManager {

  initCore(app) {
    // 入口方法
    this.app = app;
    // 加载配置
    InitManager.loadConfig();
    // 加载http错误处理
    InitManager.loadHttpException();
    // 使用统一成功响应中间件（必须在路由之前，否则 handler 里 res.success 是 undefined）
    app.use(resHander);
    // 加载路由
    this.initLoadRouters();
    // 404 兜底（必须在路由之后、错误处理之前）
    app.use((req, res, next) => next(new global.errs.NotFound()));
    // 使用错误捕获中间件（4 个参数，必须是最后一个）
    app.use(catchError);
  };

  // 加载全部路由
  initLoadRouters() {
    // 绝对路径
    const apiDirectory = `${process.cwd()}/routes`;
    // 路由自动加载
    requireDirectory(module, apiDirectory, {
      visit: whenLoadModule.bind(this)
    });

    // 判断 requireDirectory 加载的模块是否为路由
    function whenLoadModule(route) {
      if (route instanceof express.Router) {
        this.app.use(global.config.api.prefix, route);
      }
    }
  }

  static loadConfig(path = '') {
    const configPath = path || process.cwd() + '/config/index.js';
    const config = require(configPath);
    global.config = config;
  }

  static loadHttpException() {
    const errors = require('./http/http-exception');
    global.errs = errors;
  }

}

module.exports = new InitManager();