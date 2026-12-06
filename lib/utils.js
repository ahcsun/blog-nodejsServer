const os = require('os');

/** 数组去重 */
const arrayUnique = (arr = []) => {
  // [...new Set(arr)]
  return Array.from(new Set(arr));
};

/** 判断是否数组 */
const isArray = (val) => Array.isArray(val);

/** 数组去重（别名） */
const unique = arrayUnique;

/** 求并集 */
const arrayGetUnion = (a = [], b = []) => {
  return a.concat(
    b.filter((v) => {
      return a.indexOf(v) === -1;
    })
  );
};

/** 求交集 */
const arrayGetIntersection = (a = [], b = []) => {
  return a.filter((v) => {
    return b.indexOf(v) > -1;
  });
};

/**
 * 求差集，a:[1,2,3]，b:[2,4,5]，结果：[1,3]
 * a:[2,4,5]，b:[1,2,3]，结果：[4,5]
 */
const arrayGetDifference = (a = [], b = []) => {
  return a.filter((v) => {
    return b.indexOf(v) === -1;
  });
};

//将富文本标题平面对象根据等级关系转成对应的数据结构
const transferByTocList = (tocList) => {

  if (!tocList) return [];

  //当标题数据长度小于2 或者没有层级关系的情况 直接返回数据
  if (tocList.length < 2 || arrayUnique(tocList.map(toc => toc.type)).length < 2) return tocList;

  const stack = [], result = [];

  let min = 6; //最小h标签等级

  function createTocItem(toc) {
    return {
      ...toc,
      children: []
    }
  }

  function childrenTocItem(tocItem) {

    const top = stack[stack.length - 1]; //获取栈顶的数据
    if (!top) {
      // 初始化栈顶数据为空
      stack.push(tocItem);
    } else if (tocItem.type.substring(6) > top.type.substring(6)) {
      //如果当前toc对象的h等级 > 栈顶toc对象的h等级
      top.children.push(tocItem);
      stack.push(tocItem);
    } else {
      //否则将数出栈
      stack.pop();
      childrenTocItem(tocItem);
    }

  }

  for (const toc of tocList) {
    if (toc.type.substring(6) < min) {
      min = +toc.type.substring(6);
    }
  }

  for (const toc of tocList) {

    const tocItem = createTocItem(toc);

    if (+tocItem.type.substring(6) === min) {
      //找出并添加没有子节点的toc对象
      result.push(tocItem);
    }
    //处理可能有子节点的toc对象
    childrenTocItem(tocItem);

  }

  return result;
};

/**
 * 扁平化数据转树型
 */
const arrayToTree = ({
  originArr = [],
  originPid = 1,
  originIdKey = 'id',
  originPidKey = 'pid',
  resChildrenKey = 'children',
  resIdKey = undefined,
  resPidKey = undefined,
}) => {
  // eslint-disable-next-line no-shadow
  const handleToTree = (arr = [], pid) => {
    // 循环，获取该id的children
    function loop(_pid) {
      // 保存得到的数据
      const res = [];
      // 遍历原数组
      for (let i = 0; i < arr.length; i += 1) {
        const item = arr[i];
        if (resIdKey && item[originIdKey] !== undefined) {
          item[resIdKey] = item[originIdKey];
          delete item[originIdKey];
        }
        if (resPidKey && item[originPidKey] !== undefined) {
          item[resPidKey] = item[originPidKey];

          delete item[originPidKey];
        }
        // @ts-ignore
        if (item[originPidKey] === _pid || item[resPidKey] === _pid) {
          // 如果遍历到当前item的p_id等于目标_pid，在将该item插入到res前，
          // 先遍历该item的id，找到原数组arr里面该item的所有children后，再将该item连同找到的children一起插入到res
          // item[resChildrenKey] = loop(item[resIdKey] || item[originIdKey]);
          // @ts-ignore
          const children = loop(item[resIdKey] || item[originIdKey]);
          if (children.length) item[resChildrenKey] = children;
          // 如果当前item的p_id等于目标_pid，则将这个item插入res
          res.push(item);
        }
      }
      return res;
    }

    return loop(pid);
  };
  const data = JSON.parse(JSON.stringify(originArr));
  return handleToTree(data, originPid);
};

/**
 * 时间戳转换成日期工具类
 * @param time 传入的时间戳
 * @returns {string} 返回的日期string
 */
const getDate = (time, type = '') => {
	//当前时间和GMT时间差值
	// let sub = type == '' ? 0 : new Date().getTimezoneOffset() * 60 * 1000
	let now = new Date(time),
		y = now.getFullYear(),
		m = now.getMonth() + 1,
		d = now.getDate()
	return y + '-' + (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d) + ' ' + now.toTimeString().substr(0, 8)
}

/**
 * 格式化时间
 * @param {*} fmt
 * @param {*} date
 * @returns
 */
const dateFormat = (fmt, date) => {
	let ret
	const opt = {
		'Y+': date.getFullYear().toString(), // 年
		'm+': (date.getMonth() + 1).toString(), // 月
		'd+': date.getDate().toString(), // 日
		'H+': date.getHours().toString(), // 时
		'M+': date.getMinutes().toString(), // 分
		'S+': date.getSeconds().toString(), // 秒
		// 有其他格式化字符需求可以继续添加，必须转化成字符串
	}
	for (let k in opt) {
		ret = new RegExp('(' + k + ')').exec(fmt)
		if (ret) {
			fmt = fmt.replace(ret[1], ret[1].length == 1 ? opt[k] : opt[k].padStart(ret[1].length, '0'))
		}
	}
	return fmt
}

const  getNowDate = () => {
	var date = new Date()
	var sign1 = '-'
	var sign2 = ':'
	var year = date.getFullYear() // 年
	var month = date.getMonth() + 1 // 月
	var day = date.getDate() // 日
	var hour = date.getHours() // 时
	var minutes = date.getMinutes() // 分
	var seconds = date.getSeconds() //秒
	var weekArr = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期天']
	var week = weekArr[date.getDay()]
	// 给一位数数据前面加 “0”
	if (month >= 1 && month <= 9) {
		month = '0' + month
	}
	if (day >= 0 && day <= 9) {
		day = '0' + day
	}
	if (hour >= 0 && hour <= 9) {
		hour = '0' + hour
	}
	if (minutes >= 0 && minutes <= 9) {
		minutes = '0' + minutes
	}
	if (seconds >= 0 && seconds <= 9) {
		seconds = '0' + seconds
	}
	var currentdate = year + sign1 + month + sign1 + day + ' ' + hour + sign2 + minutes + sign2 + seconds
	return currentdate
}

/**
 * 获取当前机器的ip地址
 */
const getIpAddress = () => {
  const interfaces = os.networkInterfaces(), ipv4Arr = [];
  for (let inter in interfaces) {
    interfaces[inter].forEach( item => {
      if (item.family === 'IPv4') {
        ipv4Arr.push(item.address);
      }
    });
  }
  return ipv4Arr;
}

module.exports = {
  arrayUnique,
  isArray,
  unique,
  arrayGetUnion,
  arrayGetIntersection,
  arrayGetDifference,
  transferByTocList,
  arrayToTree,
  getDate,
  dateFormat,
  getNowDate,
  getIpAddress
}