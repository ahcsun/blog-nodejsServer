class FormatResult {
  fail(errorInfo = {}, errorMsg = '操作失败', errorCode = 10001) {
    return {
      errorMsg,
      errorInfo,
      errorCode
    }
  }

  success(msg = 'success',code = 200) {
    return {
      msg,
      code
    }
  }

  json(data, msg = 'success',  code = 200) {
    return {
      code,
      msg,
      data
    }
  }
}

module.exports = {
  FormatResult
}
