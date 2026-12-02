/**
 * @description 校验中间件，把 LinValidator 包成 Express 中间件
 * @description Validation middleware wrapping LinValidator for Express
 * @description 只做格式校验，DB 校验放 service 层
 */
module.exports = (ValidatorClass) => async (req, res, next) => {
  const v = new ValidatorClass();

  // 格式校验（正则、长度、邮箱格式、两次密码一致等）
  // 失败会 throw ParametersException，Express 5 自动 next(err)，不会往下走
  await v.validate(req);

  // 校验通过，把 validator 实例挂到 req.v
  // handler 里需要拿"解析后的值"（如 isInt 转成的数字）时用 req.v.get('body.xxx')
  req.v = v;

  next();
};