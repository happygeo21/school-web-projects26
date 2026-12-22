/* 앱 목록. 새 앱은 data/<code>.json 을 넣고 여기에 코드 한 개만 더한다. */
(function (root) {
  const apps = ['01-01', '01-02', '01-03', '02-01', '02-02', '02-03', '02-04', '03-01', '03-02', '03-03', '04-01', '04-02', '04-03'];
  if (typeof module !== 'undefined' && module.exports) module.exports = apps;
  else (root.WG = root.WG || {}).apps = apps;
})(this);
