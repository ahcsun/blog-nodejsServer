/**
 * Validator performs validation of the given object based on its metadata.
 */
var Validator = /** @class */ (function () {
  class Validator {
    constructor() {
      // -------------------------------------------------------------------------
      // Private Properties
      // -------------------------------------------------------------------------
      this.validatorJs = require("validator");
    }
    /**
       * Checks if given value is not empty (!== '', !== null, !== undefined).
       */
    isNotEmpty(value) {
      return value !== "" && value !== null && value !== undefined;
    }
  }
  return Validator;
})();

module.exports = Validator;
