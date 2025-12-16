const createAuto = ({ func, errMsg }) => (...args) => args.length !== func.length ? (value) => (func.apply(null, [...args, value]) ? undefined : new Error(errMsg.apply(null, args))) : func.apply(null, args);

/**
 *获取文本字节长度
 */
const getByteLength = (type, val) => {
	var bytesCount = 0
	if (val && val.length > 0) {
		var str = new String(val)
		for (var i = 0, n = str.length; i < n; i++) {
			var c = str.charCodeAt(i)
			if ((c >= 0x0001 && c <= 0x007e) || (0xff60 <= c && c <= 0xff9f)) {
				bytesCount += 1
			} else {
				if (type === 'utf8') {
					bytesCount += 3
				} else {
					bytesCount += 2
				}
			}
		}
	}
	return bytesCount
}

/**
 * 名称特殊字符限制
 */
const limitSpecialCharacters = (val, ...options) => {
  // return /^([^`~!@#$%^&*()+\[\]\\;',.\/{}|:\"<>?~！@#￥%……&*（）——+|{}【】‘；：”“’、？\t\s])+$/.test(val)
  return /^[\u4E00-\u9FA5A-Za-z0-9_]+$/.test(val);
};

/**
 * 验证是否符合 URL 格式
 */
const isURL = createAuto({
	func: (val) => /^(https?|ftp|file):\/\/[-A-Za-z0-9+&@#/%?=~_|!\[\]:,.;]+[-A-Za-z0-9+&@#/%=~_|]$/.test(val),
	errMsg: () => 'URL格式验证失败',
})

//url必须以/开头
const urlFirst = createAuto({
	func: (value) => {
		return new RegExp('^/.*$').test(value)
	},
	errMsg: () => $t('global.strUrlMustStart'),
})

/**
 * 虚拟服务 - 域名验证
 */
const isDonameSub = (val) => {
	return /^((https|http)?:\/\/)?(([0-9a-zA-Z_!~*'().&=+$%-]+: )?[0-9a-zA-Z_!~*'().&=+$%-]+@)?(([0-9]{1,3}\.){3}[0-9]{1,3}|([0-9a-zA-Z_!~*'()-]+\.)*([0-9a-zA-Z*][0-9a-zA-Z-*]{0,61})?[0-9a-zA-Z*]\.[a-zA-Z*]{2,6})(:([0-9]{1,4}|[1-5]{1}[0-9]{4}|[6]{1}[0-5]{2}[0-3]{1}[0-5]{1}))?((\/?)|(\/[0-9a-zA-Z_!~*'().?:@&=+$,%#-]+)+\/?)$/.test(val);
}

/**
 * URL验证
 * @param value
 * @returns {*}
 */
const validateResponseUrl = (value) => {
	value = value.trim()

	var rep_reg = /[\.\?:&\/=]/g
	var tmp_url = value.replace(rep_reg, '_')
	//特殊字符
	if (!validateName(tmp_url) || value.indexOf(' ') >= 0) {
		return {
			valid: false,
			message: 'url不能包含特殊字符和空格',
		}
	}
	//验证..
	var fmtReg = /\.\./
	if (fmtReg.test(value)) {
		return {
			valid: false,
			message: "'URL格式不正确,请重新输入"  //'URL格式不正确,请重新输入',
		}
	}
	return {
		valid: true,
	}

  // 判断是否包含特殊字符
  function validateName(str) {
    if (str.indexOf('=') >= 0) {
      return false
    }
    var reg = /[`~!@#$%^&*()+\[\]\\;',.\/{}|:\"<>?~！@#￥%……&*（）——+|{}【】‘；：”“’。，、？\t]/
    return !reg.test(str)
  }

}

module.exports = {
  getByteLength,
  limitSpecialCharacters,
  isURL,
  urlFirst,
  isDonameSub,
  validateResponseUrl
};
