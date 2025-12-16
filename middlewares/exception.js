const { HttpException } = require('@core/http/http-exception');

const catchError = async (err, req, res, next) => {
  if (err instanceof HttpException) {
    res.status(err.status).send({
      code: err.code,
      msg: err.message,
      request: `${req.method} ${req.path}`
    });

  } else {
    if (req.app.get('env') === 'dev') {
      throw err;
    }
    res.status(500).send({
      code: 9999,
      msg: '未知错误',
      request: `${req.method} ${req.path}`
    });
  };

};

module.exports = catchError
