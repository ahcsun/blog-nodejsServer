const lodash_1 = require("lodash");
const validator_1 = require("validator");
const class_validator_1 = require("./class-validator");

/**
 * Validator扩展类
 */
class ExtendedValidator extends class_validator_1 {
    /**
     * 检查一个object是否具有某个属性
     * @param obj
     * @param path
     *
     * ```js
     * hasProperty({a:"l"},"a")
     * ```
     */
    hasProperty(obj, path) {
        return lodash_1.has(obj, path);
    }
    /**
     * 检查一个object的某个属性是否为空
     * @param obj
     * @param path
     *
     * ```js
     * objPropertyIsNotEmpty({ a : { b: "c" }, "a.b" })
     * ```
     */
    objPropertyIsNotEmpty(obj, path) {
        if (!this.hasProperty(obj, path)) {
            return false;
        }
        return this.isNotEmpty(lodash_1.get(obj, path));
    }
    /**
     * 检查一个object的多个属性是否为空
     * @param obj
     * @param paths
     *
     * ```js
     * objPropertiesIsNotEmpty({a: {b:"c", d: "e"}}, ["a.b","a.d"])
     * ```
     */
    objPropertiesIsNotEmpty(obj, paths) {
        for (const path of paths) {
            if (!this.hasProperty(obj, path)) {
                return false;
            }
            if (!this.isNotEmpty(lodash_1.get(obj, path))) {
                return false;
            }
        }
        return true;
    }
    /**
     * 字符串转int
     * @param input 输入字符串
     * @param radix 精度
     */
    toInt(input, radix) {
        return validator_1.toInt(input, radix);
    }
    /**
     * 字符串转float
     * @param input 输入字符串
     */
    toFloat(input) {
        return validator_1.toFloat(input);
    }
    /**
     * 字符串转boolean
     * @param input 输入字符串
     */
    toBoolean(input) {
        return validator_1.toBoolean(input);
    }
    /**
     * 字符串转Date
     * @param input 输入字符串
     */
    toDate(input) {
        return validator_1.toDate(input);
    }
    /**
     * 检查字符串是否为float
     * @param str 输入字符串
     * @param options 参数项
     */
    isFloat(str, options) {
        return validator_1.isFloat(str, options);
    }
    /**
     * 检查number是否为float
     * @param input 输入number
     * @param options 参数项
     */
    isFloat2(input, options) {
        return validator_1.isFloat(input + '', options);
    }
    /**
     * 检查字符串是否为int
     * @param str 输入字符串
     * @param options 参数项
     */
    isInt2(str, options) {
        return validator_1.isInt(str, options);
    }
    /**
     * 检查number是否为int
     * @param input 输入number
     * @param options 参数项
     */
    isInt3(input, options) {
        return validator_1.isInt(input + '', options);
    }
}

/**
 * 全局的校验器
 * extendedValidator
 */
module.exports = {
    ExtendedValidator,
    extendedValidator: new ExtendedValidator()
}

