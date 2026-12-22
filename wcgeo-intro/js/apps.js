/* 앱 목록. 새 앱은 data/<code>.json 을 넣고 여기에 코드 한 개만 더한다. */
(function (root) {
  const apps = ['01-03', '02-01', '03-01', '03-02', '04-01'];
  if (typeof module !== 'undefined' && module.exports) module.exports = apps;
  else (root.WG = root.WG || {}).apps = apps;
})(this);
