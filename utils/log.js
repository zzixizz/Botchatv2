const chalk = require('chalk');

// Hàm tạo màu giả lập gradient bằng chalk
const gradientFix = {
  multiline: (str) => str
};

module.exports = (data, option) => {
  let coloredData = '';

  switch (option) {
    case 'warn':
      coloredData = chalk.yellow.bold('『 WARN 』 → ' + data);
      console.log(coloredData);
      break;
    case 'error':
      coloredData = chalk.bold.hex('#FF0000')('『 WARN 』 → ') + chalk.bold.red(data);
      console.log(coloredData);
      break;
    default:
      coloredData = chalk.magenta.bold(`${option} : ` + data);
      console.log(coloredData);
      break;
  }
};

module.exports.loader = (data, option) => {
  let coloredData = '';

  switch (option) {
    case 'warn':
      coloredData = chalk.cyan.bold('『 TatsuYTB 』→ ' + data);
      console.log(coloredData);
      break;
    case 'error':
      coloredData = chalk.bold.hex('#FF0000')('『 TatsuYTB 』→ ') + chalk.bold.red(data);
      console.log(coloredData);
      break;
    default:
      coloredData = chalk.green.bold('『 HungPrcd 』→ ' + data);
      console.log(coloredData);
      break;
  }
};
