(() => {
  const STORAGE_RECORDS = 'kaigo_records_v1';
  const STORAGE_USERS = 'kaigo_users_v1';
  const STORAGE_MASTERS = 'kaigo_masters_v1';

  const MASTER_DEFS = {
    recordType: { label: '記録紙タイプ', ids: ['record-type'], defaults: ['介護記録紙', '看護記録紙', 'リハ記録紙', '精神記録紙'] },
    respState: { label: '呼吸状態', ids: ['body-resp-state'], defaults: ['浅い', '平静', '促拍'] },
    wheeze: { label: '喘鳴', ids: ['body-wheeze'], defaults: ['有', '無'] },
    coughType: { label: '咳（種類）', ids: ['body-cough-type'], defaults: ['乾性', '湿性'] },
    sputumType: { label: '痰（有無）', ids: ['body-sputum-type'], defaults: ['有', '無'] },
    breathSound: { label: '呼吸音（右・左）', ids: ['body-breath-r', 'body-breath-l'], defaults: ['有', '無'] },
    advType: { label: '副雑音（種類）', ids: ['adv-r-upper-type', 'adv-r-middle-type', 'adv-r-lower-type', 'adv-l-upper-type', 'adv-l-lower-type'], defaults: ['なし', '水泡音', '捻髪音', 'いびき音', '笛音'] },
    advPhase: { label: '副雑音（呼吸位相）', ids: ['adv-r-upper-phase', 'adv-r-middle-phase', 'adv-r-lower-phase', 'adv-l-upper-phase', 'adv-l-lower-phase'], defaults: ['吸気', '呼気', '吸気・呼気'] },
    heartMurmur: { label: '心雑音', ids: ['body-heart-murmur'], defaults: ['なし', 'あり'] },
    stoolVol: { label: '排便量', ids: ['k-stool-vol'], defaults: ['小', '中', '多'] },
    stoolProp: { label: '便性状', ids: ['k-stool-prop'], defaults: ['下痢', '軟便', '普通便', '硬便'] },
    bowelSound: { label: '腸蠕動', ids: ['k-bowel-sound'], defaults: ['弱い', '良', '亢進'] },
    urineVol: { label: '排尿量', ids: ['k-urine-vol'], defaults: ['小', '中', '多'] },
    bathCare: { label: '入浴介助', ids: ['k-bath-care'], defaults: ['有', '無'] },
    bathMethod: { label: '入浴方法', ids: ['k-bath-method'], defaults: ['入浴', 'シャワー浴'] },
    dressing: { label: '更衣介助', ids: ['k-dressing'], defaults: ['一部介助', '全介助'] },
    tubeType: { label: '経管栄養 種類', ids: ['k-tube-type'], defaults: ['胃ろう', '経鼻', '腸ろう'] },
    conditionStatus: { label: '状況', ids: ['condition-status'], defaults: ['安定', '変化あり', '異常あり'] },
  };

  let records = loadJSON(STORAGE_RECORDS, []);
  let users = loadJSON(STORAGE_USERS, []);
  let masters = loadJSON(STORAGE_MASTERS, {});
  let filterAllDates = false;

  // DOM要素
  const views = {
    list: document.getElementById('view-list'),
    form: document.getElementById('view-form'),
    data: document.getElementById('view-data'),
  };
  const navBtns = {
    list: document.getElementById('btn-nav-list'),
    new: document.getElementById('btn-nav-new'),
    data: document.getElementById('btn-nav-data'),
  };

  const filterDateEl = document.getElementById('filter-date');
  const searchUserEl = document.getElementById('search-user');
  const recordListEl = document.getElementById('record-list-container');
  const userSelectEl = document.getElementById('user-select');
  const userNameEl = document.getElementById('user-name');

  // 初期化
  function init() {
    filterDateEl.value = todayStr();
    initMasters();
    renderAllMasterSelects();
    renderMasterManager();
    renderUserSelect();
    renderImportedUsersInfo();
    renderRecordList();
    bindEvents();
  }

  function initMasters() {
    let changed = false;
    Object.keys(MASTER_DEFS).forEach(key => {
      if (!Array.isArray(masters[key])) {
        masters[key] = [...MASTER_DEFS[key].defaults];
        changed = true;
      }
    });
    if (changed) saveMasters();
  }

  function saveMasters() {
    localStorage.setItem(STORAGE_MASTERS, JSON.stringify(masters));
  }

  function renderAllMasterSelects() {
    Object.keys(MASTER_DEFS).forEach(key => {
      const items = masters[key] || [];
      MASTER_DEFS[key].ids.forEach(id => {
        const sel = document.getElementById(id);
        if (!sel) return;
        const current = sel.value;
        const placeholder = key === 'recordType' || key === 'conditionStatus' ? '' : '-';
        sel.innerHTML = placeholder ? `<option value="">${placeholder}</option>` : '';
        items.forEach(item => {
          const opt = document.createElement('option');
          opt.value = item;
          opt.textContent = item;
          sel.appendChild(opt);
        });
        if (current && items.includes(current)) sel.value = current;
      });
    });
  }

  function renderMasterManager() {
    const keySel = document.getElementById('master-key-select');
    if (!keySel) return;
    if (keySel.options.length === 0) {
      Object.keys(MASTER_DEFS).forEach(key => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = MASTER_DEFS[key].label;
        keySel.appendChild(opt);
      });
    }
    const currentKey = keySel.value || 'respState';
    const listEl = document.getElementById('master-items-list');
    listEl.innerHTML = '';
    (masters[currentKey] || []).forEach((item, idx) => {
      const tag = document.createElement('div');
      tag.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#f9fafb;border:1px solid #dce1e5;border-radius:6px;';
      tag.innerHTML = `<span>${escapeHTML(item)}</span><button type="button" class="sub-btn" style="padding:2px 8px;color:#c62828;">削除</button>`;
      tag.querySelector('button').addEventListener('click', () => {
        masters[currentKey].splice(idx, 1);
        saveMasters();
        renderAllMasterSelects();
        renderMasterManager();
      });
      listEl.appendChild(tag);
    });
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveRecords() {
    localStorage.setItem(STORAGE_RECORDS, JSON.stringify(records));
  }

  function saveUsers() {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  }

  function todayStr() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }

  function nowTimeStr() {
    const d = new Date();
    return d.toTimeString().slice(0, 5);
  }

  function switchView(name) {
    Object.values(views).forEach(v => v.classList.remove('active'));
    Object.values(navBtns).forEach(b => b.classList.remove('active'));
    views[name].classList.add('active');
    if (name === 'list') navBtns.list.classList.add('active');
    if (name === 'form') navBtns.new.classList.add('active');
    if (name === 'data') navBtns.data.classList.add('active');
    window.scrollTo(0, 0);
  }

  function bindEvents() {
    navBtns.list.addEventListener('click', () => {
      renderRecordList();
      switchView('list');
    });
    navBtns.new.addEventListener('click', () => {
      openNewForm();
    });
    navBtns.data.addEventListener('click', () => {
      switchView('data');
    });

    document.getElementById('btn-back-list').addEventListener('click', () => {
      renderRecordList();
      switchView('list');
    });

    // 日付フィルタ
    filterDateEl.addEventListener('change', () => {
      filterAllDates = false;
      renderRecordList();
    });
    document.getElementById('btn-prev-day').addEventListener('click', () => shiftDate(-1));
    document.getElementById('btn-next-day').addEventListener('click', () => shiftDate(1));
    document.getElementById('btn-all-dates').addEventListener('click', () => {
      filterAllDates = !filterAllDates;
      document.getElementById('btn-all-dates').textContent = filterAllDates ? '日付指定' : '全期間';
      renderRecordList();
    });
    searchUserEl.addEventListener('input', renderRecordList);

    // 利用者プルダウン連動
    userSelectEl.addEventListener('change', () => {
      if (userSelectEl.value) userNameEl.value = userSelectEl.value;
    });

    // 打刻
    document.getElementById('btn-stamp-in').addEventListener('click', () => {
      document.getElementById('actual-in-time').value = nowTimeStr();
    });
    document.getElementById('btn-stamp-out').addEventListener('click', () => {
      document.getElementById('actual-out-time').value = nowTimeStr();
    });

    // おつり自動計算（要素がある場合のみ）
    const shopDep = document.getElementById('shop-deposit');
    const shopSpt = document.getElementById('shop-spent');
    if (shopDep && shopSpt) {
      const calcChange = () => {
        const dep = Number(shopDep.value || 0);
        const spent = Number(shopSpt.value || 0);
        document.getElementById('shop-change').value = dep || spent ? `${dep - spent} 円` : '';
      };
      shopDep.addEventListener('input', calcChange);
      shopSpt.addEventListener('input', calcChange);
    }

    // 保存・印刷
    document.getElementById('btn-save-draft').addEventListener('click', () => saveForm('draft'));
    document.getElementById('btn-save-confirm').addEventListener('click', () => saveForm('confirmed'));
    document.getElementById('btn-print-record').addEventListener('click', printCurrentForm);

    // CSV出力・インポート・初期化
    document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
    document.getElementById('btn-import-csv').addEventListener('click', importCSV);

    // マスタ管理
    document.getElementById('master-key-select')?.addEventListener('change', renderMasterManager);
    document.getElementById('btn-master-add')?.addEventListener('click', () => {
      const key = document.getElementById('master-key-select').value;
      const input = document.getElementById('master-new-item');
      const val = input.value.trim();
      if (!val) return;
      if (!masters[key].includes(val)) {
        masters[key].push(val);
        saveMasters();
        renderAllMasterSelects();
        renderMasterManager();
      }
      input.value = '';
    });
    document.getElementById('btn-master-reset')?.addEventListener('click', () => {
      const key = document.getElementById('master-key-select').value;
      if (confirm(`「${MASTER_DEFS[key].label}」の選択肢を初期値に戻しますか？`)) {
        masters[key] = [...MASTER_DEFS[key].defaults];
        saveMasters();
        renderAllMasterSelects();
        renderMasterManager();
      }
    });
    document.getElementById('btn-clear-all').addEventListener('click', () => {
      if (confirm('保存されているすべての介護記録を削除しますか？この操作は取り消せません。')) {
        records = [];
        saveRecords();
        renderRecordList();
        alert('すべての記録データを初期化しました。');
      }
    });
  }

  function shiftDate(days) {
    filterAllDates = false;
    document.getElementById('btn-all-dates').textContent = '全期間';
    const d = new Date(filterDateEl.value || todayStr());
    d.setDate(d.getDate() + days);
    filterDateEl.value = d.toISOString().slice(0, 10);
    renderRecordList();
  }

  function renderUserSelect() {
    userSelectEl.innerHTML = '<option value="">-- 利用者を選択 --</option>';
    users.forEach(u => {
      const opt = document.createElement('option');
      opt.value = u.name;
      opt.textContent = u.memo ? `${u.name} (${u.memo})` : u.name;
      userSelectEl.appendChild(opt);
    });
  }

  function renderImportedUsersInfo() {
    const el = document.getElementById('imported-users-info');
    el.textContent = users.length > 0
      ? `現在 ${users.length} 名の利用者データが登録されています。`
      : '登録されている利用者データはありません（直接入力は可能です）。';
  }

  function renderRecordList() {
    const targetDate = filterDateEl.value;
    const query = searchUserEl.value.trim().toLowerCase();

    const filtered = records.filter(r => {
      if (!filterAllDates && targetDate && r.serviceDate !== targetDate) return false;
      if (query && !r.userName.toLowerCase().includes(query)) return false;
      return true;
    }).sort((a, b) => (b.serviceDate + b.startTime).localeCompare(a.serviceDate + a.startTime));

    if (filtered.length === 0) {
      recordListEl.innerHTML = '<div class="card text-muted">該当する介護記録はありません。「＋ 新規記録」から作成できます。</div>';
      return;
    }

    recordListEl.innerHTML = '';
    filtered.forEach(r => {
      const card = document.createElement('div');
      card.className = `record-card ${r.status === 'confirmed' ? 'confirmed' : ''}`;
      const statusLabel = r.status === 'confirmed' ? '確定済' : '一時保存';
      card.innerHTML = `
        <div class="record-card-main">
          <div class="record-card-title">${escapeHTML(r.userName)} <span class="badge ${r.status === 'confirmed' ? 'badge-confirmed' : 'badge-draft'}">${statusLabel}</span></div>
          <div class="record-card-meta">
            ${escapeHTML(r.serviceDate)} ${escapeHTML(r.startTime || '')}〜${escapeHTML(r.endTime || '')}
            ｜ 担当: ${escapeHTML(r.staffNames || '-')}
            ｜ 状況: ${escapeHTML(r.conditionStatus || '安定')}
          </div>
        </div>
        <div class="record-card-actions">
          <button type="button" class="sub-btn btn-del-rec">削除</button>
        </div>
      `;
      card.querySelector('.record-card-main').addEventListener('click', () => openEditForm(r.id));
      card.querySelector('.btn-del-rec').addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`${r.userName} 様（${r.serviceDate}）の記録を削除しますか？`)) {
          records = records.filter(item => item.id !== r.id);
          saveRecords();
          renderRecordList();
        }
      });
      recordListEl.appendChild(card);
    });
  }

  function openNewForm() {
    document.getElementById('record-form').reset();
    document.getElementById('record-id').value = '';
    document.getElementById('service-date').value = filterDateEl.value || todayStr();
    updateStatusBadge('draft');
    switchView('form');
  }

  function openEditForm(id) {
    const r = records.find(item => item.id === id);
    if (!r) return;
    document.getElementById('record-form').reset();
    document.getElementById('record-id').value = r.id;
    userNameEl.value = r.userName || '';
    document.getElementById('staff-names').value = r.staffNames || '';
    document.getElementById('service-date').value = r.serviceDate || '';
    document.getElementById('start-time').value = r.startTime || '';
    document.getElementById('end-time').value = r.endTime || '';
    document.getElementById('record-type').value = r.recordType || '介護記録紙';
    setRadio('billingType', r.billingType || '介護保険');
    document.getElementById('actual-in-time').value = r.actualInTime || '';
    document.getElementById('actual-out-time').value = r.actualOutTime || '';
    document.getElementById('service-code-main').value = r.serviceCodeMain || '';
    document.getElementById('service-code-add').value = r.serviceCodeAdd || '';

    setCheckboxes('precheck', r.precheck || []);
    document.getElementById('last-defecation-date').value = r.lastDefecationDate || '';
    document.getElementById('travel-time').value = r.travelTime || '';
    document.getElementById('travel-distance').value = r.travelDistance || '';
    document.getElementById('precheck-note').value = r.precheckNote || '';

    document.getElementById('vital-temp').value = r.vitalTemp || '';
    document.getElementById('vital-pulse').value = r.vitalPulse || '';
    document.getElementById('vital-arrhythmia').checked = !!r.vitalArrhythmia;
    document.getElementById('vital-bp-high').value = r.vitalBpHigh || '';
    document.getElementById('vital-bp-low').value = r.vitalBpLow || '';
    document.getElementById('vital-spo2').value = r.vitalSpo2 || '';
    document.getElementById('vital-re-temp').value = r.vitalReTemp || '';
    document.getElementById('vital-re-pulse').value = r.vitalRePulse || '';
    document.getElementById('vital-re-arrhythmia').checked = !!r.vitalReArrhythmia;
    document.getElementById('vital-re-bp-high').value = r.vitalReBpHigh || '';
    document.getElementById('vital-re-bp-low').value = r.vitalReBpLow || '';
    document.getElementById('vital-re-spo2').value = r.vitalReSpo2 || '';
    document.getElementById('body-height').value = r.bodyHeight || '';
    document.getElementById('body-weight').value = r.bodyWeight || '';
    document.getElementById('vital-note').value = r.vitalNote || '';

    document.getElementById('body-resp-rate').value = r.bodyRespRate || '';
    document.getElementById('body-resp-state').value = r.bodyRespState || '';
    document.getElementById('body-wheeze').value = r.bodyWheeze || '';
    document.getElementById('body-cough-type').value = r.bodyCoughType || '';
    document.getElementById('body-cough').value = r.bodyCough || '';
    document.getElementById('body-sputum-type').value = r.bodySputumType || '';
    document.getElementById('body-sputum').value = r.bodySputum || '';
    document.getElementById('body-breath-r').value = r.bodyBreathR || '';
    document.getElementById('body-breath-l').value = r.bodyBreathL || '';
    document.getElementById('adv-r-upper-type').value = r.advRUpperType || '';
    document.getElementById('adv-r-upper-phase').value = r.advRUpperPhase || '';
    document.getElementById('adv-r-middle-type').value = r.advRMiddleType || '';
    document.getElementById('adv-r-middle-phase').value = r.advRMiddlePhase || '';
    document.getElementById('adv-r-lower-type').value = r.advRLowerType || '';
    document.getElementById('adv-r-lower-phase').value = r.advRLowerPhase || '';
    document.getElementById('adv-l-upper-type').value = r.advLUpperType || '';
    document.getElementById('adv-l-upper-phase').value = r.advLUpperPhase || '';
    document.getElementById('adv-l-lower-type').value = r.advLLowerType || '';
    document.getElementById('adv-l-lower-phase').value = r.advLLowerPhase || '';
    document.getElementById('body-edema').value = r.bodyEdema || '';
    document.getElementById('body-heart-murmur').value = r.bodyHeartMurmur || '';
    document.getElementById('body-status-note').value = r.bodyStatusNote || '';

    setCheckboxes('excretion', r.excretion || []);
    document.getElementById('stool-info').value = r.stoolInfo || '';
    document.getElementById('urine-info').value = r.urineInfo || '';
    document.getElementById('blood-stool').checked = !!r.bloodStool;
    document.getElementById('blood-urine').checked = !!r.bloodUrine;
    document.getElementById('excretion-note').value = r.excretionNote || '';

    setCheckboxes('mealType', r.mealType || []);
    document.getElementById('meal-appetite').value = r.mealAppetite || '';
    document.getElementById('meal-content').value = r.mealContent || '';
    document.getElementById('meal-intake').value = r.mealIntake || '';
    document.getElementById('water-intake').value = r.waterIntake || '';
    document.getElementById('meal-note').value = r.mealNote || '';

    document.getElementById('med-check').checked = !!r.medCheck;
    setCheckboxes('mobility', r.mobility || []);
    setCheckboxes('grooming', r.grooming || []);
    document.getElementById('care1-note').value = r.care1Note || '';

    setCheckboxes('care2', r.care2 || []);
    document.getElementById('care2-note').value = r.care2Note || '';

    setCheckboxes('care3', r.care3 || []);
    document.getElementById('care3-note').value = r.care3Note || '';

    setCheckboxes('life', r.life || []);
    document.getElementById('shop-deposit').value = r.shopDeposit || '';
    document.getElementById('shop-spent').value = r.shopSpent || '';
    document.getElementById('shop-change').value = r.shopChange || '';
    document.getElementById('life-note').value = r.lifeNote || '';

    setVal('k-stool-vol', r.kStoolVol);
    setVal('k-stool-prop', r.kStoolProp);
    setVal('k-bowel-sound', r.kBowelSound);
    setChk('k-blood-stool', r.kBloodStool);
    setChk('k-abd-dist', r.kAbdDist);
    setChk('k-flatus', r.kFlatus);
    setVal('k-stool-note', r.kStoolNote);
    setVal('k-urine-vol', r.kUrineVol);
    setVal('k-urine-freq', r.kUrineFreq);
    setVal('k-foley-ml', r.kFoleyMl);
    setVal('k-foley-time', r.kFoleyTime);
    setChk('k-blood-urine', r.kBloodUrine);
    setCheckboxes('kUrineProp', r.kUrineProp || []);
    setVal('k-urine-note', r.kUrineNote);
    setCheckboxes('kExcretionCare', r.kExcretionCare || []);
    setVal('k-excretion-care-note', r.kExcretionCareNote);

    setVal('k-bath-care', r.kBathCare);
    setVal('k-bath-method', r.kBathMethod);
    setVal('k-dressing', r.kDressing);
    setCheckboxes('kBathPart', r.kBathPart || []);
    setChk('k-sheet-change', r.kSheetChange);
    setVal('k-wipe-part', r.kWipePart);
    setVal('k-clean-note', r.kCleanNote);
    setCheckboxes('kGrooming', r.kGrooming || []);

    setVal('k-tube-type', r.kTubeType);
    setVal('k-balloon-ml', r.kBalloonMl);
    setVal('k-solid-ml', r.kSolidMl);
    setVal('k-water-ml', r.kWaterMl);
    setCheckboxes('kProc', r.kProc || []);
    setVal('k-proc-ml', r.kProcMl);
    setVal('k-cath-fr', r.kCathFr);
    setVal('k-hot-flow', r.kHotFlow);
    setVal('k-wound-info', r.kWoundInfo);
    setVal('k-med-info', r.kMedInfo);
    setVal('k-proc-note', r.kProcNote);

    setCheckboxes('kDevice', r.kDevice || []);
    setVal('k-family-guide', r.kFamilyGuide);
    setVal('k-device-note', r.kDeviceNote);

    setCheckboxes('kRiha', r.kRiha || []);
    setVal('k-riha-note', r.kRihaNote);

    setCheckboxes('kLab', r.kLab || []);
    setVal('k-lab-other', r.kLabOther);
    setVal('k-lab-note', r.kLabNote);

    document.getElementById('detail-report').value = r.detailReport || '';
    setCheckboxes('exitCheck', r.exitCheck || []);
    document.getElementById('family-msg').value = r.familyMsg || '';
    document.getElementById('handover-msg').value = r.handoverMsg || '';
    document.getElementById('condition-status').value = r.conditionStatus || '安定';
    document.getElementById('importance-level').value = r.importanceLevel || '1';

    document.getElementById('kango-resp-rate').value = r.kangoRespRate || '';
    document.getElementById('kango-resp-note').value = r.kangoRespNote || '';
    document.getElementById('kango-skin').value = r.kangoSkin || '';
    document.getElementById('kango-pain').value = r.kangoPain || '';
    document.getElementById('kango-bs').value = r.kangoBs || '';
    document.getElementById('kango-bs-time').value = r.kangoBsTime || '';
    document.getElementById('kango-sleep').value = r.kangoSleep || '';
    document.getElementById('kango-foley-vol').value = r.kangoFoleyVol || '';
    document.getElementById('kango-foley-state').value = r.kangoFoleyState || '';
    setCheckboxes('kangoCare', r.kangoCare || []);
    document.getElementById('kango-care-detail').value = r.kangoCareDetail || '';
    document.getElementById('riha-count').value = r.rihaCount || '';
    setCheckboxes('rihaItems', r.rihaItems || []);
    document.getElementById('riha-note').value = r.rihaNote || '';
    document.getElementById('seishin-place').value = r.seishinPlace || '';
    document.getElementById('seishin-next-date').value = r.seishinNextDate || '';
    document.getElementById('seishin-life').value = r.seishinLife || '';
    document.getElementById('seishin-mental').value = r.seishinMental || '';
    document.getElementById('seishin-care').value = r.seishinCare || '';

    updateStatusBadge(r.status);
    switchView('form');
  }

  function updateStatusBadge(status) {
    const badge = document.getElementById('form-status-badge');
    if (status === 'confirmed') {
      badge.textContent = '確定済';
      badge.className = 'badge badge-confirmed';
    } else {
      badge.textContent = '一時保存 / 編集中';
      badge.className = 'badge badge-draft';
    }
  }

  function collectFormData(status) {
    return {
      id: document.getElementById('record-id').value || `rec_${Date.now()}`,
      status,
      updatedAt: new Date().toISOString(),
      userName: userNameEl.value.trim(),
      staffNames: document.getElementById('staff-names').value.trim(),
      serviceDate: document.getElementById('service-date').value,
      startTime: document.getElementById('start-time').value,
      endTime: document.getElementById('end-time').value,
      recordType: document.getElementById('record-type').value,
      billingType: getRadio('billingType'),
      actualInTime: document.getElementById('actual-in-time').value,
      actualOutTime: document.getElementById('actual-out-time').value,
      serviceCodeMain: document.getElementById('service-code-main').value.trim(),
      serviceCodeAdd: document.getElementById('service-code-add').value.trim(),

      precheck: getCheckboxes('precheck'),
      lastDefecationDate: document.getElementById('last-defecation-date').value,
      travelTime: document.getElementById('travel-time').value,
      travelDistance: document.getElementById('travel-distance').value,
      precheckNote: document.getElementById('precheck-note').value,

      vitalTemp: document.getElementById('vital-temp').value,
      vitalPulse: document.getElementById('vital-pulse').value,
      vitalArrhythmia: document.getElementById('vital-arrhythmia').checked,
      vitalBpHigh: document.getElementById('vital-bp-high').value,
      vitalBpLow: document.getElementById('vital-bp-low').value,
      vitalSpo2: document.getElementById('vital-spo2').value,
      vitalReTemp: document.getElementById('vital-re-temp').value,
      vitalRePulse: document.getElementById('vital-re-pulse').value,
      vitalReArrhythmia: document.getElementById('vital-re-arrhythmia').checked,
      vitalReBpHigh: document.getElementById('vital-re-bp-high').value,
      vitalReBpLow: document.getElementById('vital-re-bp-low').value,
      vitalReSpo2: document.getElementById('vital-re-spo2').value,
      bodyHeight: document.getElementById('body-height').value,
      bodyWeight: document.getElementById('body-weight').value,
      vitalNote: document.getElementById('vital-note').value,

      bodyRespRate: document.getElementById('body-resp-rate').value,
      bodyRespState: document.getElementById('body-resp-state').value,
      bodyWheeze: document.getElementById('body-wheeze').value,
      bodyCoughType: document.getElementById('body-cough-type').value,
      bodyCough: document.getElementById('body-cough').value,
      bodySputumType: document.getElementById('body-sputum-type').value,
      bodySputum: document.getElementById('body-sputum').value,
      bodyBreathR: document.getElementById('body-breath-r').value,
      bodyBreathL: document.getElementById('body-breath-l').value,
      advRUpperType: document.getElementById('adv-r-upper-type').value,
      advRUpperPhase: document.getElementById('adv-r-upper-phase').value,
      advRMiddleType: document.getElementById('adv-r-middle-type').value,
      advRMiddlePhase: document.getElementById('adv-r-middle-phase').value,
      advRLowerType: document.getElementById('adv-r-lower-type').value,
      advRLowerPhase: document.getElementById('adv-r-lower-phase').value,
      advLUpperType: document.getElementById('adv-l-upper-type').value,
      advLUpperPhase: document.getElementById('adv-l-upper-phase').value,
      advLLowerType: document.getElementById('adv-l-lower-type').value,
      advLLowerPhase: document.getElementById('adv-l-lower-phase').value,
      bodyEdema: document.getElementById('body-edema').value,
      bodyHeartMurmur: document.getElementById('body-heart-murmur').value,
      bodyStatusNote: document.getElementById('body-status-note').value,

      excretion: getCheckboxes('excretion'),
      stoolInfo: document.getElementById('stool-info').value,
      urineInfo: document.getElementById('urine-info').value,
      bloodStool: document.getElementById('blood-stool').checked,
      bloodUrine: document.getElementById('blood-urine').checked,
      excretionNote: document.getElementById('excretion-note').value,

      mealType: getCheckboxes('mealType'),
      mealAppetite: document.getElementById('meal-appetite').value,
      mealContent: document.getElementById('meal-content').value,
      mealIntake: document.getElementById('meal-intake').value,
      waterIntake: document.getElementById('water-intake').value,
      mealNote: document.getElementById('meal-note').value,

      medCheck: document.getElementById('med-check').checked,
      mobility: getCheckboxes('mobility'),
      grooming: getCheckboxes('grooming'),
      care1Note: document.getElementById('care1-note').value,

      care2: getCheckboxes('care2'),
      care2Note: document.getElementById('care2-note').value,

      care3: getCheckboxes('care3'),
      care3Note: document.getElementById('care3-note').value,

      life: getCheckboxes('life'),
      shopDeposit: document.getElementById('shop-deposit').value,
      shopSpent: document.getElementById('shop-spent').value,
      shopChange: document.getElementById('shop-change').value,
      lifeNote: document.getElementById('life-note').value,

      kStoolVol: getVal('k-stool-vol'),
      kStoolProp: getVal('k-stool-prop'),
      kBowelSound: getVal('k-bowel-sound'),
      kBloodStool: getChk('k-blood-stool'),
      kAbdDist: getChk('k-abd-dist'),
      kFlatus: getChk('k-flatus'),
      kStoolNote: getVal('k-stool-note'),
      kUrineVol: getVal('k-urine-vol'),
      kUrineFreq: getVal('k-urine-freq'),
      kFoleyMl: getVal('k-foley-ml'),
      kFoleyTime: getVal('k-foley-time'),
      kBloodUrine: getChk('k-blood-urine'),
      kUrineProp: getCheckboxes('kUrineProp'),
      kUrineNote: getVal('k-urine-note'),
      kExcretionCare: getCheckboxes('kExcretionCare'),
      kExcretionCareNote: getVal('k-excretion-care-note'),

      kBathCare: getVal('k-bath-care'),
      kBathMethod: getVal('k-bath-method'),
      kDressing: getVal('k-dressing'),
      kBathPart: getCheckboxes('kBathPart'),
      kSheetChange: getChk('k-sheet-change'),
      kWipePart: getVal('k-wipe-part'),
      kCleanNote: getVal('k-clean-note'),
      kGrooming: getCheckboxes('kGrooming'),

      kTubeType: getVal('k-tube-type'),
      kBalloonMl: getVal('k-balloon-ml'),
      kSolidMl: getVal('k-solid-ml'),
      kWaterMl: getVal('k-water-ml'),
      kProc: getCheckboxes('kProc'),
      kProcMl: getVal('k-proc-ml'),
      kCathFr: getVal('k-cath-fr'),
      kHotFlow: getVal('k-hot-flow'),
      kWoundInfo: getVal('k-wound-info'),
      kMedInfo: getVal('k-med-info'),
      kProcNote: getVal('k-proc-note'),

      kDevice: getCheckboxes('kDevice'),
      kFamilyGuide: getVal('k-family-guide'),
      kDeviceNote: getVal('k-device-note'),

      kRiha: getCheckboxes('kRiha'),
      kRihaNote: getVal('k-riha-note'),

      kLab: getCheckboxes('kLab'),
      kLabOther: getVal('k-lab-other'),
      kLabNote: getVal('k-lab-note'),

      detailReport: document.getElementById('detail-report').value,
      exitCheck: getCheckboxes('exitCheck'),
      familyMsg: document.getElementById('family-msg').value,
      handoverMsg: document.getElementById('handover-msg').value,
      conditionStatus: document.getElementById('condition-status').value,
      importanceLevel: document.getElementById('importance-level').value,

      kangoRespRate: document.getElementById('kango-resp-rate').value,
      kangoRespNote: document.getElementById('kango-resp-note').value,
      kangoSkin: document.getElementById('kango-skin').value,
      kangoPain: document.getElementById('kango-pain').value,
      kangoBs: document.getElementById('kango-bs').value,
      kangoBsTime: document.getElementById('kango-bs-time').value,
      kangoSleep: document.getElementById('kango-sleep').value,
      kangoFoleyVol: document.getElementById('kango-foley-vol').value,
      kangoFoleyState: document.getElementById('kango-foley-state').value,
      kangoCare: getCheckboxes('kangoCare'),
      kangoCareDetail: document.getElementById('kango-care-detail').value,
      rihaCount: document.getElementById('riha-count').value,
      rihaItems: getCheckboxes('rihaItems'),
      rihaNote: document.getElementById('riha-note').value,
      seishinPlace: document.getElementById('seishin-place').value,
      seishinNextDate: document.getElementById('seishin-next-date').value,
      seishinLife: document.getElementById('seishin-life').value,
      seishinMental: document.getElementById('seishin-mental').value,
      seishinCare: document.getElementById('seishin-care').value,
    };
  }

  function saveForm(status) {
    if (!userNameEl.value.trim() || !document.getElementById('service-date').value) {
      alert('利用者名と提供日は必須です。');
      return;
    }
    const data = collectFormData(status);
    const idx = records.findIndex(r => r.id === data.id);
    if (idx >= 0) records[idx] = data;
    else records.push(data);

    document.getElementById('record-id').value = data.id;
    saveRecords();
    updateStatusBadge(status);
    alert(status === 'confirmed' ? '記録を確定保存しました。' : '一時保存しました。');
  }

  function printCurrentForm() {
    const r = collectFormData('confirmed');
    const html = `
      <div class="print-sheet">
        <div class="print-header">
          <div><strong>介護サービス実施記録紙</strong></div>
          <div>提供日: ${escapeHTML(r.serviceDate)} (${escapeHTML(r.startTime)}〜${escapeHTML(r.endTime)})</div>
        </div>
        <table class="print-table">
          <tr><th>利用者名</th><td>${escapeHTML(r.userName)} 様</td><th>担当職員</th><td>${escapeHTML(r.staffNames)}</td></tr>
          <tr><th>算定区分</th><td>${escapeHTML(r.billingType)} (${escapeHTML(r.recordType || '介護記録紙')})</td><th>入退室打刻</th><td>入室 ${escapeHTML(r.actualInTime || '-')} / 退室 ${escapeHTML(r.actualOutTime || '-')}</td></tr>
          <tr><th>算定項目</th><td colspan="3">基本: ${escapeHTML(r.serviceCodeMain)} ／ 加算: ${escapeHTML(r.serviceCodeAdd)}</td></tr>
          <tr><th>バイタル</th><td colspan="3">体温:${escapeHTML(r.vitalTemp)}℃ 脈拍:${escapeHTML(r.vitalPulse)} 血圧:${escapeHTML(r.vitalBpHigh)}/${escapeHTML(r.vitalBpLow)} SpO2:${escapeHTML(r.vitalSpo2)}%</td></tr>
          <tr><th>事前チェック</th><td colspan="3">${escapeHTML(r.precheck.join('、'))} ${escapeHTML(r.precheckNote)}</td></tr>
          <tr><th>身体介護1</th><td colspan="3">排泄:[${escapeHTML(r.excretion.join(','))}] 食事:[${escapeHTML(r.mealType.join(','))} 摂取:${escapeHTML(r.mealIntake)} 水分:${escapeHTML(r.waterIntake)}ml] 移動/整容:[${escapeHTML(r.mobility.concat(r.grooming).join(','))}]</td></tr>
          <tr><th>身体介護2・3</th><td colspan="3">${escapeHTML(r.care2.concat(r.care3).join('、'))}</td></tr>
          <tr><th>生活援助</th><td colspan="3">${escapeHTML(r.life.join('、'))} ${r.shopChange ? `(預り:${r.shopDeposit}円 買物:${r.shopSpent}円 おつり:${r.shopChange})` : ''}</td></tr>
          ${(r.kangoCare.length || r.kangoBs || r.rihaItems.length || r.seishinCare) ? `<tr><th>看護・リハ・精神</th><td colspan="3">${r.kangoBs ? `血糖:${escapeHTML(r.kangoBs)} ` : ''}${escapeHTML(r.kangoCare.concat(r.rihaItems).join('、'))} ${escapeHTML(r.kangoCareDetail)} ${escapeHTML(r.seishinCare)}</td></tr>` : ''}
          <tr><th>詳細報告</th><td colspan="3">${escapeHTML(r.detailReport)}</td></tr>
          <tr><th>ご家族への連絡</th><td colspan="3">${escapeHTML(r.familyMsg)}</td></tr>
          <tr><th>申送り・状況</th><td colspan="3">[${escapeHTML(r.conditionStatus)}] ${escapeHTML(r.handoverMsg)}</td></tr>
          <tr><th>退出確認</th><td colspan="3">${escapeHTML(r.exitCheck.join('、'))}</td></tr>
        </table>
        <div style="text-align:right; margin-top:20px;">確認印・サイン：＿＿＿＿＿＿＿＿＿＿＿＿＿＿</div>
      </div>
    `;
    document.getElementById('print-content').innerHTML = html;
    window.print();
  }

  function exportCSV() {
    if (records.length === 0) {
      alert('出力する記録がありません。');
      return;
    }
    const headers = [
      'ID', '状態', '提供日', '開始時刻', '終了時刻', '入室打刻', '退室打刻',
      '利用者名', '訪問職員', '記録紙タイプ', '算定区分', '基本項目', '加算項目',
      '体温', '脈拍', '血圧最高', '血圧最低', 'SpO2',
      '事前チェック', '排泄介助', '食事介助', '水分摂取ml', '移動・整容',
      '身体介護2', '身体介護3', '生活援助', '看護処置・検査', '血糖値', 'リハ回数・内容', '精神看護内容', '詳細報告', 'ご家族への連絡', '申送り事項', '状況', '重要度', '退出確認'
    ];
    const rows = records.map(r => [
      r.id, r.status, r.serviceDate, r.startTime, r.endTime, r.actualInTime, r.actualOutTime,
      r.userName, r.staffNames, r.recordType || '介護記録紙', r.billingType, r.serviceCodeMain, r.serviceCodeAdd,
      r.vitalTemp, r.vitalPulse, r.vitalBpHigh, r.vitalBpLow, r.vitalSpo2,
      (r.precheck || []).join('/'), (r.excretion || []).join('/'), (r.mealType || []).join('/'), r.waterIntake,
      (r.mobility || []).concat(r.grooming || []).join('/'),
      (r.care2 || []).join('/'), (r.care3 || []).join('/'), (r.life || []).join('/'),
      (r.kangoCare || []).join('/'), r.kangoBs, `${r.rihaCount ? r.rihaCount + '回 ' : ''}${(r.rihaItems || []).join('/')}`, r.seishinCare,
      r.detailReport, r.familyMsg, r.handoverMsg, r.conditionStatus, r.importanceLevel, (r.exitCheck || []).join('/')
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaigo_records_${todayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importCSV() {
    const fileInput = document.getElementById('csv-import-file');
    const file = fileInput.files[0];
    if (!file) {
      alert('CSVファイルを選択してください。');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
      const imported = [];
      lines.forEach((line, index) => {
        const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim());
        if (index === 0 && (cols[0] === '利用者名' || cols[0].toLowerCase() === 'name')) return;
        if (cols[0]) imported.push({ name: cols[0], memo: cols[1] || '' });
      });
      if (imported.length === 0) {
        alert('取り込めるデータが見つかりませんでした。');
        return;
      }
      users = imported;
      saveUsers();
      renderUserSelect();
      renderImportedUsersInfo();
      alert(`${imported.length} 名の利用者データを取り込みました。`);
    };
    reader.readAsText(file, 'UTF-8');
  }

  // ヘルパー
  // 安全なDOM取得・設定ヘルパー
  function getVal(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
  }
  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val ?? '';
  }
  function getChk(id) {
    const el = document.getElementById(id);
    return el ? el.checked : false;
  }
  function setChk(id, val) {
    const el = document.getElementById(id);
    if (el) el.checked = !!val;
  }

  function getCheckboxes(name) {
    return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map(el => el.value);
  }
  function setCheckboxes(name, values) {
    document.querySelectorAll(`input[name="${name}"]`).forEach(el => {
      el.checked = values.includes(el.value);
    });
  }
  function getRadio(name) {
    const el = document.querySelector(`input[name="${name}"]:checked`);
    return el ? el.value : '';
  }
  function setRadio(name, value) {
    document.querySelectorAll(`input[name="${name}"]`).forEach(el => {
      el.checked = el.value === value;
    });
  }
  function escapeHTML(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[s]));
  }

  init();
})();
