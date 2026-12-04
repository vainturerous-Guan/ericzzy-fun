/* 知识体系总结频道：学科 × 阶段 两个维度切换，内容从 content/*.json 加载。
 * 目录视图按「册 → 单元 → 知识点（核心内容）」展开；脑图视图按「领域 → 主题 → 知识点（标册）」展开。 */
(function () {
  'use strict';

  var CONTENT = {
    'math-primary-low': 'content/math-primary-low.json'
  };

  function $(id) { return document.getElementById(id); }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    var a = attrs || {};
    Object.keys(a).forEach(function (key) {
      var value = a[key];
      if (value == null || value === false) return;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value === true ? '' : String(value));
    });
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child == null) continue;
      node.append(child.nodeType ? child : document.createTextNode(child));
    }
    return node;
  }

  function currentSelection() {
    var params = new URLSearchParams(location.search);
    var subject = params.get('subject') || 'math';
    var stage = params.get('stage') || 'primary-low';
    if (!CONTENT[subject + '-' + stage]) { subject = 'math'; stage = 'primary-low'; }
    return { subject: subject, stage: stage };
  }

  function syncTabs(selection) {
    document.querySelectorAll('#subject-tabs .ks-tab').forEach(function (tab) {
      var on = tab.getAttribute('data-subject') === selection.subject;
      tab.classList.toggle('on', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('#stage-tabs .ks-tab').forEach(function (tab) {
      var on = tab.getAttribute('data-stage') === selection.stage;
      tab.classList.toggle('on', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function renderBooks(data) {
    var frag = document.createDocumentFragment();
    data.books.forEach(function (book) {
      var details = el('details', { class: 'ks-book', open: true });
      details.append(el('summary', { text: book.label }));
      book.units.forEach(function (unit) {
        var unitBox = el('section', { class: 'ks-unit' });
        unitBox.append(el('h3', { class: 'ks-unit-name', text: unit.name }),
          el('span', { class: 'ks-domain', text: unit.domain }));
        var list = el('ul', { class: 'ks-points' });
        unit.points.forEach(function (point) {
          var li = el('li', { class: 'ks-point' });
          li.append(el('strong', { class: 'ks-point-name', text: point.name }),
            el('p', { class: 'ks-point-core', text: point.core }));
          list.append(li);
        });
        unitBox.append(list);
        details.append(unitBox);
      });
      frag.append(details);
    });
    return frag;
  }

  function renderMindmap(data) {
    var frag = document.createDocumentFragment();
    data.mindmap.forEach(function (branch) {
      var details = el('details', { class: 'ks-mm-branch', open: true });
      details.append(el('summary', { text: branch.domain }));
      branch.themes.forEach(function (theme) {
        var themeBox = el('div', { class: 'ks-mm-theme' });
        themeBox.append(el('h4', { text: theme.name }));
        var row = el('div', { class: 'ks-mm-points' });
        theme.points.forEach(function (point) {
          var chip = el('span', { class: 'ks-mm-point' }, point.name);
          (point.books || []).forEach(function (book) {
            chip.append(el('em', { class: 'ks-mm-book', text: book }));
          });
          row.append(chip);
        });
        themeBox.append(row);
        details.append(themeBox);
      });
      frag.append(details);
    });
    return frag;
  }

  function render(data) {
    document.title = data.title + ' · 知识体系总结';
    var area = $('content-area');
    area.replaceChildren();
    area.removeAttribute('aria-busy');

    area.append(el('div', { class: 'ks-title-row' },
      el('h1', { text: data.title }),
      el('span', { class: 'ks-status', text: data.status || '' })));
    area.append(el('p', { class: 'ks-meta', text: '更新于 ' + data.updated }));

    if (data.intro) area.append(el('p', { class: 'ks-lede', text: data.intro }));
    if (data.references && data.references.length) {
      var refs = el('ul', { class: 'ks-refs' });
      data.references.forEach(function (ref) { refs.append(el('li', { text: ref })); });
      var refBox = el('div', { class: 'ks-ref-box' });
      refBox.append(el('span', { class: 'ks-ref-title', text: '参考来源（内容为个人梳理，非照抄）：' }), refs);
      area.append(refBox);
    }

    var toggle = el('div', { class: 'ks-view-toggle', role: 'group', 'aria-label': '视图' });
    var catalogBtn = el('button', { type: 'button', class: 'on', text: '知识点目录' });
    var mapBtn = el('button', { type: 'button', text: '知识脑图' });
    toggle.append(catalogBtn, mapBtn);
    area.append(toggle);

    var catalogView = el('div', { class: 'ks-catalog' }, renderBooks(data));
    var mapView = el('div', { class: 'ks-mindmap', hidden: true }, renderMindmap(data));
    area.append(catalogView, mapView);

    catalogBtn.addEventListener('click', function () {
      catalogBtn.classList.add('on'); mapBtn.classList.remove('on');
      catalogView.hidden = false; mapView.hidden = true;
    });
    mapBtn.addEventListener('click', function () {
      mapBtn.classList.add('on'); catalogBtn.classList.remove('on');
      mapView.hidden = false; catalogView.hidden = true;
    });
  }

  function renderEmpty(subjectName, stageName) {
    var area = $('content-area');
    area.replaceChildren();
    area.removeAttribute('aria-busy');
    area.append(el('div', { class: 'ks-empty' },
      el('h2', { text: (subjectName || '') + (stageName || '') + ' · 筹备中' }),
      el('p', { text: '这个阶段的知识体系还在梳理中，会按个人思路逐一增补。' })));
  }

  function load() {
    var selection = currentSelection();
    syncTabs(selection);
    var url = CONTENT[selection.subject + '-' + selection.stage];
    if (!url) {
      renderEmpty('', '');
      return;
    }
    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(render)
      .catch(function (err) {
        var area = $('content-area');
        area.replaceChildren();
        area.append(el('p', { class: 'ks-loading', text: '内容加载失败（' + err.message + '）。' }));
      });
  }

  document.querySelectorAll('#subject-tabs .ks-tab, #stage-tabs .ks-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (tab.disabled) return;
      var params = new URLSearchParams(location.search);
      var subject = tab.getAttribute('data-subject');
      var stage = tab.getAttribute('data-stage');
      if (subject) params.set('subject', subject);
      if (stage) params.set('stage', stage);
      var qs = params.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
      load();
    });
  });

  load();
})();
