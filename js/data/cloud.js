/* Bunyan — where the server is (server/README.md): the automatic backup (js/engine/backup.js), and the
   sign-in and commitment board (js/engine/cloud.js), which board turns on.
   url is empty until the server is deployed: then nothing of either is shown, so nothing appears that
   cannot work. Fill it with the Worker's address, then bump js/version.js and sw.js. */
var CLOUD={url:"",board:false};
export {CLOUD};
