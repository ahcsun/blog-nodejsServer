/***
 * 根据条件提取类的属性值
 */
const findMembers = function (instance, { prefix, specifiedType, filter }) {
  // 递归函数
  function _find(instance) {
    //基线条件（跳出递归）
    if (instance.__proto__ === null) return [];

    let names = Reflect.ownKeys(instance);

    names = names.filter((name) => {
      // 过滤掉不满足条件的属性或方法名
      return _shouldKeep(name);
    });

    return [...names, ..._find(instance.__proto__)];
  }

  function _shouldKeep(value) {
    if (filter) {
      if (filter(value)) {
        return true;
      }
    }
    if (prefix) if (value.startsWith(prefix)) return true;
    if (specifiedType)
      if (instance[value] instanceof specifiedType) return true;
  }

  return _find(instance);
};

const getAllFieldNames = (obj, option) => {
  let keys = Reflect.ownKeys(obj);
  return prefixAndFilter(keys, option);
};

const getAllMethodNames = (obj, option) => {
  let methods = new Set();
  // tslint:disable-next-line:no-conditional-assignment
  while ((obj = Reflect.getPrototypeOf(obj))) {
    let keys = Reflect.ownKeys(obj);
    keys.forEach((k) => methods.add(k));
  }
  let keys = Array.from(methods.values());
  return prefixAndFilter(keys, option);
};

function prefixAndFilter(keys, option) {
  option && option.prefix && (keys = keys.filter((key) => key.toString().startsWith(option.prefix)));
  option && option.filter && (keys = keys.filter(option.filter));
  return keys;
}

module.exports = {
  findMembers,
  getAllFieldNames,
  getAllMethodNames,
};
