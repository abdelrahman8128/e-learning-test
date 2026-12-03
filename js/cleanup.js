/* =========================================================================
   cleanup.js — end-of-lab sequence. Waste and cleaning follow three
   steps only, the same for every experiment:
   1. discard all samples in the designated waste container,
   2. wash all used glassware and equipment at the sink,
   3. hand the materials over to the laboratory technicians.
   Safety items (burners off, cooling, carrying rack, clear pathway,
   gloves off, hand washing) complete the session.
   ========================================================================= */
(function (L) {
  'use strict';

  var Cleanup = L.Cleanup = {};
  var UI = L.UI, Safety = L.Safety;

  function S() { return L.S; }
  function liveTubes() { return S().exps.filter(function (e) { return e.tube.loc !== 'disposed'; }); }

  Cleanup.start = function () {
    S().phase = 'cleanup';
    UI.modal({
      title: '🧽 All four tests complete — cleanup time',
      body: '<p>Before you can leave, complete the cleanup sequence. Your task list (left) tracks each item:</p><ol class="clean-list">' +
        Cleanup.tasks().map(function (t) { return '<li>' + t.text + '</li>'; }).join('') + '</ol>' +
        '<p class="tiny"><strong>Waste and cleaning:</strong> 1. Discard all samples in the designated waste container. 2. Wash all used glassware and equipment at the sink. 3. Hand over the materials to the laboratory technicians after washing. Carry tubes in the <strong>carrying rack</strong>.</p>',
      buttons: [{ label: 'Start cleanup', cls: 'primary' }]
    });
  };

  Cleanup.tasks = function () {
    var c = S().cleanup, tubes = liveTubes();
    return [
      { id: 'burners', text: 'Turn off all Bunsen burners', done: !S().burners.bench1.lit && !S().burners.bench2.lit },
      { id: 'cool', text: 'Allow heated tubes to cool before handling', done: tubes.every(function (e) { return e.tube.temp < 40; }) },
      { id: 'collect', text: 'Collect every tube into the carrying rack (no loose tubes)', done: tubes.every(function (e) { return e.tube.loc === 'carry' || e.tube.loc === 'returned'; }) },
      { id: 'waste', text: 'Discard all samples in the designated waste container', done: tubes.every(function (e) { return e.tube.washStage >= 1; }) },
      { id: 'wash', text: 'Wash all used glassware and equipment at the sink', done: tubes.every(function (e) { return e.tube.washStage >= 2; }) },
      { id: 'return', text: 'Hand over the materials to the laboratory technicians', done: c.returned },
      { id: 'path', text: 'Keep entrance & exit pathways clear', done: c.stool === 'stowed' },
      { id: 'hands', text: 'Finally, remove gloves and wash hands', done: !S().ppe.gloves && c.handsWashed }
    ];
  };

  Cleanup.allDone = function () { return Cleanup.tasks().every(function (t) { return t.done; }); };

  /* ------------------------------------------------------------------ */
  /* Views                                                               */
  /* ------------------------------------------------------------------ */
  Cleanup.benchView = function (station, exp) {
    var c = S().cleanup;
    var here = S().exps.filter(function (e) { return e.tube.where === station && ['rack', 'hand', 'holder'].indexOf(e.tube.loc) !== -1; });
    var b = S().burners[station];
    var h = '<div class="bench cleanup" data-drop="bench"><div class="bench-head"><span class="exp-tag">Cleanup</span><h2>' + L.STATIONS[station].name + '</h2></div>';
    h += '<div class="clean-grid">';
    if (here.length) {
      here.forEach(function (e) {
        var t = e.tube;
        h += '<div class="clean-tube"><div class="tube-wrap" data-drag="ctube:' + e.id + '" data-label="Used test tube" tabindex="0" role="button">' + UI.tubeSVG(L.Exp.visual(e)) + '</div>' +
          L.Exp.tubeMeta(e) +
          (t.loc !== 'hand' ? '<button class="btn sm" data-act="c-pickup" data-v="' + e.id + '">✋ Pick up by hand</button>' : '') + '</div>';
      });
      h += '<div class="zone carry-zone" data-drop="carry-rack"><div class="zone-ico">' + UI.icon.rack(carried().length) + '</div><div class="zone-lbl">Your carrying rack<br><small>Drag tubes here</small></div></div>';
    } else {
      h += '<div class="clean-empty">' + (S().exps.some(function (e) { return e.id === (L.Exp.stationExp(station) || {}).id && e.tube.loc === 'broken'; }) ? 'Broken tube — reported.' : 'No tubes left at this station.') + '</div>';
    }
    h += '<div class="clean-side">';
    if (b) {
      h += '<div class="zone burner-zone"><div class="zone-ico">' + UI.icon.burner(b.lit) + '</div><div class="zone-lbl">Bunsen burner — ' + (b.lit ? '<strong class="red">still lit</strong>' : 'off') + '</div>' +
        (b.lit ? '<button class="btn sm danger" data-act="burner-off">Turn off gas</button>' : '') + '</div>';
    }
    h += '</div></div></div>';
    if (station === 'hood') h = h.replace('class="bench cleanup"', 'class="bench cleanup hood-clean"');
    return h;
  };

  function carried() { return S().exps.filter(function (e) { return e.tube.loc === 'carry'; }); }

  // washStage: 0 = contains the sample · 1 = sample discarded in the designated waste container · 2 = washed at the sink
  var WASH = [
    { label: 'Discard the sample in the designated waste container' },
    { label: 'Wash at the sink' }
  ];

  Cleanup.sinkView = function () {
    var c = S().cleanup, phase = S().phase;
    var h = '<div class="panel sink-view"><h2>🚰 Sink & washing station</h2>';
    if (phase !== 'cleanup') {
      return h + '<p>After the experiments, wash all used glassware and equipment here.</p></div>';
    }
    var here = carried();
    if (!here.length && !c.returned) h += '<p>Collect the used tubes in your carrying rack and bring them here.</p>';
    here.forEach(function (e) {
      var t = e.tube, d = L.expDef(e.id);
      h += '<div class="wash-row"><div class="tube-wrap static sm">' + UI.tubeSVG(L.Exp.visual(e)) + '</div><div class="wash-body"><strong>Tube from Experiment ' + d.num + '</strong> <span class="temp">' + Math.round(t.temp) + ' °C</span>' +
        (t.washStage === 0 ? '<p class="tiny">Still contains the sample.</p>' : '<p class="tiny">Sample discarded in the designated waste container.</p>') +
        '<div class="wash-steps">' +
        (t.washStage === 0 ? '<button class="btn sm" data-act="c-sinkpour" data-v="' + e.id + '">Pour the sample down the sink</button>' : '') +
        WASH.slice(1).map(function (w, k) {
          var i = k + 1;
          return '<button class="btn sm ' + (t.washStage > i ? 'done' : '') + '" data-act="c-wash" data-v="' + e.id + '" data-i="' + i + '"' + (t.washStage > i ? ' disabled' : '') + '>' + (t.washStage > i ? '✔ ' : '') + w.label + '</button>';
        }).join('') + '</div></div></div>';
    });
    h += '<div class="hand-wash"><h3>Personal hygiene (last)</h3>' +
      '<button class="btn" data-act="c-gloves"' + (S().ppe.gloves ? '' : ' disabled') + '>' + (S().ppe.gloves ? '🧤 Remove gloves' : '✔ Gloves removed') + '</button> ' +
      '<button class="btn" data-act="c-hands"' + (c.handsWashed ? ' disabled' : '') + '>' + (c.handsWashed ? '✔ Hands washed' : '🧼 Wash hands with soap and water') + '</button></div>';
    return h + '</div>';
  };

  /** One designated waste container for all samples. */
  Cleanup.wasteView = function () {
    var phase = S().phase;
    var h = '<div class="panel waste-view"><h2>🗑️ Designated waste container</h2>' +
      '<p>Discard all samples in the designated waste container after completing the experiments.</p>' +
      '<div class="waste-bins"><div class="waste-bin"><span class="big-ico">🗑️</span><strong>Designated waste container</strong><small>All samples</small></div></div>';
    if (phase !== 'cleanup') return h + '</div>';
    var here = carried().filter(function (e) { return e.tube.washStage === 0; });
    var done = carried().filter(function (e) { return e.tube.washStage >= 1; });
    if (!carried().length) h += '<p>Bring your used tubes here in the carrying rack.</p>';
    here.forEach(function (e) {
      var d = L.expDef(e.id);
      h += '<div class="waste-row"><div class="tube-wrap static sm">' + UI.tubeSVG(L.Exp.visual(e)) + '</div><div class="wash-body">' +
        '<strong>Tube from Experiment ' + d.num + ' — ' + d.title + '</strong><p class="tiny">Contains ' + L.WASTE.describe[e.id] + '.</p>' +
        '<div class="wash-steps"><button class="btn sm" data-act="c-waste" data-v="' + e.id + '">🗑️ Discard the sample</button></div></div></div>';
    });
    done.forEach(function (e) {
      h += '<p class="tiny">✔ Experiment ' + L.expDef(e.id).num + ' sample discarded. Wash the tube at the sink.</p>';
    });
    return h + '</div>';
  };

  Cleanup.techView = function () {
    var phase = S().phase, c = S().cleanup;
    var h = '<div class="panel tech-view"><div class="person">🧑‍🔧</div><h2>Laboratory technicians — hand-over</h2>';
    if (phase !== 'cleanup') return h + '<p>“Hand the materials over to us after washing them at the end of the session.”</p></div>';
    if (c.returned) return h + '<p>“All materials received — thank you.”</p></div>';
    h += '<p>“Hand over the washed glassware and equipment here.”</p>' +
      '<div class="zone tech-drop" data-drop="technician">' + UI.icon.rack(carried().length) + '<span>Hand over here</span></div>' +
      '<button class="btn primary" data-act="c-return">↩ Hand over the materials</button>';
    return h + '</div>';
  };

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */
  Cleanup.onDrop = function (dragId, dropId, info) {
    if (dragId.indexOf('ctube:') === 0) {
      var exp = L.exp(dragId.slice(6));
      if (dropId === 'carry-rack') return collect(exp);
      if (dropId === 'bench') {
        return Safety.flag({ id: 'tube-flat-c', rule: 'glassware', cat: 'handling', severity: 'minor', title: 'Test tube laid on the bench',
          action: 'You laid the used tube down on the bench.', consequence: 'It can roll off and break, spilling its contents.', fix: 'Put it in the carrying rack.' });
      }
      if (dropId === null && info && info.drag) {
        if (exp.tube.temp >= 45 && exp.tube.loc !== 'holder') return L.Exp.burn(exp, 'carry the hot tube');
        return L.Incident.breakTube(exp, 'dropped');
      }
      return;
    }
    if (dropId === 'technician') return giveBack();
  };

  function collect(exp) {
    if (!Safety.canAct()) return;
    if (!Safety.requireGloves('handle used test tubes')) return;
    var t = exp.tube;
    if (t.temp >= 45 && t.loc !== 'holder') return L.Exp.burn(exp, 'move the hot tube into the rack');
    if (t.temp >= 45 && t.loc === 'holder') { UI.toast('The tube is still hot. Leave it in the rack to cool first.', 'warn'); return; }
    t.loc = 'carry';
    L.Score.good('collect-' + exp.id, 'Moved a used tube into the carrying rack', 'cleanup');
    UI.toast('Tube placed in your carrying rack — it moves with you.', 'good');
  }

  function giveBack() {
    var c = S().cleanup;
    if (S().station !== 'tech' || c.returned) return;
    var problems = [];
    liveTubes().forEach(function (e) {
      var d = L.expDef(e.id);
      if (e.tube.loc !== 'carry') problems.push('The tube from Experiment ' + d.num + ' is still at ' + (L.STATIONS[e.tube.where] ? L.STATIONS[e.tube.where].name : 'its bench') + '.');
      else if (e.tube.washStage < 2) problems.push('The tube from Experiment ' + d.num + ' has not been washed at the sink.');
    });
    if (problems.length) {
      return Safety.tech({
        id: 'return-incomplete', cat: 'cleanup', points: 2, rule: 'cleanup',
        title: 'Materials not ready to hand over',
        action: 'The technicians will not accept the materials yet: ' + problems.join(' '),
        consequence: 'Materials are handed over only after the samples are discarded and everything is washed.',
        fix: 'Discard all samples in the designated waste container, wash everything at the sink, then hand the materials over.', modal: true
      });
    }
    c.returned = true;
    liveTubes().forEach(function (e) { e.tube.loc = 'returned'; e.tube.where = 'tech'; });
    L.Score.good('returned', 'Handed the washed materials over to the laboratory technicians', 'cleanup', 2);
    UI.toast('Materials handed over to the laboratory technicians.', 'good');
  }

  Cleanup.act = function (name, el) {
    var c = S().cleanup;
    if (name === 'c-return') return giveBack();
    if (!Safety.canAct()) return;
    if (name === 'c-pickup') {
      var exp = L.exp(el.dataset.v);
      if (!Safety.requireGloves('handle used test tubes')) return;
      if (exp.tube.temp >= 45) return L.Exp.burn(exp, 'pick up the tube');
      exp.tube.loc = 'hand';
      UI.toast('Holding a loose tube. Put it in the carrying rack before you walk anywhere.', 'info');
      return;
    }
    if (name === 'c-sinkpour') {
      var es = L.exp(el.dataset.v);
      return Safety.flag({ id: 'sink-pour-' + es.id, rule: 'waste', cat: 'waste', severity: 'major', title: 'Sample taken to the sink — stopped',
        action: 'You tried to pour the sample down the sink.',
        consequence: 'Samples are discarded only in the designated waste container.',
        fix: 'Take the tube to the designated waste container first, then wash it at the sink.' });
    }
    if (name === 'c-waste') {
      var ew = L.exp(el.dataset.v), tw = ew.tube;
      if (S().station !== 'waste' || tw.loc !== 'carry' || tw.washStage !== 0) return;
      if (!Safety.requireGloves('discard a sample')) return;
      if (tw.temp >= 45) { UI.toast('The tube is still hot — let it cool before handling it.', 'warn'); return; }
      tw.washStage = 1; tw.contents = {};
      L.Score.good('waste-' + ew.id, 'Discarded the Experiment ' + L.expDef(ew.id).num + ' sample in the designated waste container', 'waste', 1);
      UI.toast('Sample discarded in the designated waste container.', 'good');
      return;
    }
    if (name === 'c-wash') {
      var e2 = L.exp(el.dataset.v), i = +el.dataset.i, t = e2.tube;
      if (!Safety.requireGloves('wash used test tubes')) return;
      if (t.washStage === 0) {
        return Safety.tech({ id: 'wash-before-waste', cat: 'waste', points: 1, rule: 'waste', title: 'Tube still contains the sample',
          action: 'You tried to wash a tube that still contains its sample.',
          consequence: 'Samples are discarded in the designated waste container first; the glassware is washed afterwards.',
          fix: 'Take the tube to the designated waste container first.' });
      }
      if (t.temp >= 45) {
        L.Score.violation({ id: 'thermal-shock', rule: 'hot_glass', cat: 'cleanup', severity: 'minor', title: 'Cold water on hot glass',
          action: 'You ran cold water into a tube that was still hot.', consequence: 'Sudden cooling cracks glass (thermal shock).' });
        return L.Incident.breakTube(e2, 'thermal');
      }
      if (i !== t.washStage) {
        return Safety.tech({ id: 'wash-order', cat: 'cleanup', points: 1, title: 'Steps out of order',
          action: 'You tried to "' + WASH[i].label.toLowerCase() + '" before "' + WASH[t.washStage].label.toLowerCase() + '".',
          consequence: 'Discard the sample first, then wash the glassware at the sink.',
          fix: 'Follow the steps in order.' });
      }
      t.washStage++;
      if (t.washStage === 2) L.Score.good('washed-' + e2.id, 'Washed a test tube at the sink', 'cleanup');
      return;
    }
    if (name === 'c-gloves') {
      if (!S().ppe.gloves) return;
      var pending = Cleanup.tasks().filter(function (t) { return !t.done && t.id !== 'hands' && t.id !== 'path'; });
      var doIt = function () { L.Gloves.discard(); };
      if (pending.length) {
        UI.modal({ title: 'Remove gloves now?', body: '<p>You still have cleanup tasks that involve handling used glassware or samples:</p><ul>' +
          pending.map(function (p) { return '<li>' + p.text + '</li>'; }).join('') + '</ul><p>If you remove them now, you will need a fresh pair from the PPE station to continue.</p>',
          buttons: [{ label: 'Keep gloves on' }, { label: 'Remove and discard them', onClick: doIt }] });
        return;
      }
      doIt();
      return;
    }
    if (name === 'c-hands') {
      if (S().ppe.gloves) { UI.toast('Remove your gloves first, then wash your hands.', 'info'); return; }
      c.handsWashed = true;
      L.Score.good('hands', 'Washed hands before leaving', 'cleanup');
      UI.toast('Hands washed with soap and water.', 'good');
    }
  };

  Cleanup.stool = function () {
    if (S().cleanup.stool === 'stowed') return;
    UI.choice({
      title: 'Stool in the exit aisle', prompt: 'A lab stool has been left in the middle of the main aisle leading to the emergency exit.',
      options: [
        { label: 'Push it fully under the bench', value: 'stow' },
        { label: 'Leave it — someone else will move it', value: 'leave' }
      ],
      onPick: function (v) {
        if (v === 'stow') {
          S().cleanup.stool = 'stowed';
          L.Score.good('stool', 'Cleared an obstruction from the exit pathway', 'cleanup', 2);
          UI.toast('Aisle clear — the evacuation route is free.', 'good');
        } else {
          Safety.flag({ id: 'stool', rule: 'pathways', cat: 'cleanup', severity: 'minor', title: 'Exit pathway obstructed',
            action: 'You left a stool in the main aisle that leads to the emergency exit.',
            consequence: 'In an emergency evacuation (fire, gas leak, chemical spill) people trip over obstacles in smoke or in a hurry.',
            fix: 'Push the stool under the bench to keep the pathway clear.' });
        }
        L.requestRender();
      }
    });
  };

  Cleanup.finish = function () {
    var missing = Cleanup.tasks().filter(function (t) { return !t.done; });
    if (missing.length) {
      L.Score.technique({ id: 'leave-early', cat: 'cleanup', points: 2, rule: 'cleanup', title: 'Tried to leave before cleanup was complete',
        action: missing.length + ' cleanup task(s) still open.' });
      UI.modal({ title: '🚫 You cannot sign out yet', body: '<p>Complete these cleanup tasks first:</p><ul>' +
        missing.map(function (m) { return '<li>' + m.text + '</li>'; }).join('') + '</ul>', buttons: [{ label: 'OK', cls: 'primary' }] });
      return;
    }
    S().phase = 'report';
    S().endedAt = Date.now();
    S().endReason = 'complete';
    L.Report.show();
  };
})(window.Lab);
