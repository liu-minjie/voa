const config = require('./config');
const path = require('path');
const fs = require('fs');
const dataPath = config.dataPath;
const express = require('express');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
const log4js = require('log4js');
const util = require('./util');
const app = express();
const Handlebars = require('handlebars');

// 客户端断开或响应已结束时，模板渲染的异步回调仍会写响应，触发 'error' 事件；
// 若没有监听者，Node 会将其作为未捕获异常抛出，导致整个进程退出。
// 这里统一捕获并记录，只让该请求失败，不影响服务整体存活。
app.use((req, res, next) => {
  res.on('error', (err) => {
    util.logger.voa.error(err, 'response write error');
  });
  req.on('error', (err) => {
    util.logger.voa.error(err, 'request error');
  });
  next();
});

// define the template engine
app.engine('html', function (filePath, options, callback) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      return callback(new Error(err));
    }
    const tpl = Handlebars.compile(content + '');
    callback(null, tpl(options));
  });
});

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'html');


['upload/avatar', 'upload/image/remove', 'upload/video/remove', 'upload/image/thumb'].forEach((item) => {
  const fullPath = path.join(dataPath, item);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});
// uncomment after placing your favicon in /public
//var favicon = require('serve-favicon');
//app.use(favicon(__dirname + '/public/favicon.ico'));

app.use('/public', express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.wasm') {
      res.setHeader('Content-Type', 'application/wasm');
    } else if (ext === '.mjs') {
      res.setHeader('Content-Type', 'application/javascript');
    }
  }
}));
app.use('/baby/avatar', express.static(path.join(dataPath, 'upload/avatar')));



app.use(bodyParser.json());
app.use(bodyParser.urlencoded({
  extended: false
}));
app.use(cookieParser());





const routes = require('./routes/index');



//page
app.use('/baby', require('./routes/baby'))
app.use('/word', require('./routes/word'))
app.use('/voa', require('./routes/voa'))
app.use('/song', require('./routes/song'))
app.use('/todo', require('./routes/todo'))
app.use('/', routes);


// production error handler
// no stacktraces leaked to user
app.use(function(err, req, res, next) {
  if (err.status === 404) {
      return ;
  }
});


module.exports = app;
