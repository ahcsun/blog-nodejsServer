const validator = require("validator");
const { get, last, set, cloneDeep } = require("lodash");
const { findMembers } = require("./util");
const { ParameterException } = require("./http/http-exception");
class LinValidator {
  constructor() {
    this.data = {};
    this.parsed = {};
  }

  get(path, parsed = true) {
    if (parsed) {
      //需要解析参数
      const value = get(this.parsed, path, null);
      if (value == null) {
        const keys = path.split(".");
        const key = last(keys);
        return get(this.parsed.default, key);
      }
      return value;
    } else {
      return get(this.data, path);
    }
  }

  _assembleAllParams(req) {
    return {
      body: req.body,
      query: req.query,
      path: req.params,
    };
  }

  _findMembersFilter(key) {
    if (/validate([A-Z])\w+/g.test(key)) {
      return true;
    }

    if (Array.isArray(this[key])) {
      this[key].forEach((value) => {
        if (!(value instanceof Rule)) {
          throw new Error("验证数组必须全部为Rule类型");
        }
      });

      return true;
    }

    return false;
  }

  async validate(req) {
    const params = this._assembleAllParams(req);

    this.data = cloneDeep(params);
    this.parsed = cloneDeep(params);

    const memberKeys = findMembers(this, {
      filter: this._findMembersFilter.bind(this),
    });

    const errorMsgs = [];
    for (const key of memberKeys) {
      const result = await this._check(key);

      if (!result.success) {
        errorMsgs.push(result.msg);
      }
    }

    if (errorMsgs.length != 0) {
      throw new ParameterException(errorMsgs);
    }
    return this;
  }

  async _check(key) {
    const isCustomFunc = typeof this[key] == "function" ? true : false;
    var result;
    if (isCustomFunc) {
      // 函数验证
      try {
        await this[key](this.data);
        result = new RuleResult(true);
      } catch (error) {
        result = new RuleResult( false,error.msg || error.message || "参数错误");
      }
    } else {
      // 属性验证, 数组，内有一组Rule
      const ruleField = new RuleField(this[key]);
      const { value, path } = this._findParam(key);
      
      result = ruleField.validate(value);

      if (result.pass) {
        // 如果参数路径不存在，往往是因为用户传了空值，而又设置了默认值
        if (path.length == 0) {
          set(this.parsed, ["default", key], result.legalValue);
        } else {
          set(this.parsed, path, result.legalValue);
        }
      }

    }

    if (!result.pass) {
      const msg = `${isCustomFunc ? "" : key}${result.msg}`;
      return {
        msg: msg,
        success: false,
      };
    }

    return {
      msg: "ok",
      success: true,
    };
  }

  _findParam(key) {
    var value,i = 0;
    const ctxArr = ["query", "body", "path"];

    while (i < ctxArr.length) {
      value = get(this.data, [ctxArr[i], key]);
      if (value) {
        return {
          value,
          path: [ctxArr[i], key],
        };
      }
      i++;
    }
    return {
      value: "",
      path: [],
    };
  }
}

class RuleResult {
  constructor(pass, msg = "") {
    Object.assign(this, {
      pass,
      msg,
    });
  }
}

class RuleFieldResult extends RuleResult {
  constructor(pass, msg = "", legalValue = null) {
    super(pass, msg);
    this.legalValue = legalValue;
  }
}

class Rule {
  constructor(name, msg, ...params) {
    Object.assign(this, {
      name,
      msg,
      params,
    });
  }

  validate(field) {
    if (this.name == "isOptional") return new RuleResult(true);
    const isPass = validator[this.name](field + "", ...this.params);
    if (this.name === "isEmpty" ? isPass : !isPass) {
      return new RuleResult(false, this.msg || "参数错误");
    }
    return new RuleResult(true);
  }
}

class RuleField {
  constructor(rules) {
    this.rules = rules;
  }

  validate(field) {
    const filedResult = new RuleFieldResult(false);
    for (let rule of this.rules) {
      let result = rule.validate(field);
      if (!result.pass) {
        filedResult.msg = result.msg;
        filedResult.legalValue = null;
        // 一旦一条校验规则不通过，则立即终止这个字段的验证
        return filedResult;
      }
    }
    return new RuleFieldResult(true, "", this._convert(field));
  }

  _convert(value) {
    for (let rule of this.rules) {
      if (rule.name == "isInt") {
        return parseInt(value);
      }
      if (rule.name == "isFloat") {
        return parseFloat(value);
      }
      if (rule.name == "isBoolean") {
        return value ? true : false;
      }
    }
    return value;
  }
}

module.exports = {
  Rule,
  LinValidator,
};
