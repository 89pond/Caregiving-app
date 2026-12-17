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
      setVal('actual-in-time', nowTimeStr());
    });
    document.getElementById('btn-stamp-out').addEventListener('click', () => {
      setVal('actual-out-time', nowTimeStr());
    });

    // おつり自動計算（要素がある場合のみ）
    const shopDep = document.getElementById('shop-deposit');
    const shopSpt = document.getElementById('shop-spent');
    if (shopDep && shopSpt) {
      const calcChange = () => {
        const dep = Number(shopDep.value || 0);
        const spent = Number(shopSpt.value || 0);
        setVal('shop-change', dep || spent ? `${dep - spent} 円` : '');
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
    document.getElementById('btn-export-json')?.addEventListener('click', exportJSON);
    document.getElementById('btn-import-json')?.addEventListener('click', importJSON);

    // マスタ管理
    document.getElementById('master-key-select')?.addEventListener('change', renderMasterManager);
    document.getElementById('btn-master-add')?.addEventListener('click', () => {
      const key = getVal('master-key-select');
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
      const key = getVal('master-key-select');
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
    setVal('record-id', '');
    setVal('service-date', filterDateEl.value || todayStr());
    updateStatusBadge('draft');
    switchView('form');
  }

  function openEditForm(id) {
    const r = records.find(item => item.id === id);
    if (!r) return;
    document.getElementById('record-form').reset();
    setVal('record-id', r.id);
    userNameEl.value = r.userName || '';
    setVal('staff-names', r.staffNames || '');
    setVal('service-date', r.serviceDate || '');
    setVal('start-time', r.startTime || '');
    setVal('end-time', r.endTime || '');
    setVal('record-type', r.recordType || '介護記録紙');
    setRadio('billingType', r.billingType || '介護保険');
    setVal('actual-in-time', r.actualInTime || '');
    setVal('actual-out-time', r.actualOutTime || '');
    setVal('service-code-main', r.serviceCodeMain || '');
    setVal('service-code-add', r.serviceCodeAdd || '');

    setCheckboxes('precheck', r.precheck || []);
    setVal('last-defecation-date', r.lastDefecationDate || '');
    setVal('travel-time', r.travelTime || '');
    setVal('travel-distance', r.travelDistance || '');
    setVal('precheck-note', r.precheckNote || '');

    setVal('vital-temp', r.vitalTemp || '');
    setVal('vital-pulse', r.vitalPulse || '');
    setChk('vital-arrhythmia', !!r.vitalArrhythmia);
    setVal('vital-bp-high', r.vitalBpHigh || '');
    setVal('vital-bp-low', r.vitalBpLow || '');
    setVal('vital-spo2', r.vitalSpo2 || '');
    setVal('vital-re-temp', r.vitalReTemp || '');
    setVal('vital-re-pulse', r.vitalRePulse || '');
    setChk('vital-re-arrhythmia', !!r.vitalReArrhythmia);
    setVal('vital-re-bp-high', r.vitalReBpHigh || '');
    setVal('vital-re-bp-low', r.vitalReBpLow || '');
    setVal('vital-re-spo2', r.vitalReSpo2 || '');
    setVal('body-height', r.bodyHeight || '');
    setVal('body-weight', r.bodyWeight || '');
    setVal('vital-note', r.vitalNote || '');

    setVal('body-resp-rate', r.bodyRespRate || '');
    setVal('body-resp-state', r.bodyRespState || '');
    setVal('body-wheeze', r.bodyWheeze || '');
    setVal('body-cough-type', r.bodyCoughType || '');
    setVal('body-cough', r.bodyCough || '');
    setVal('body-sputum-type', r.bodySputumType || '');
    setVal('body-sputum', r.bodySputum || '');
    setVal('body-breath-r', r.bodyBreathR || '');
    setVal('body-breath-l', r.bodyBreathL || '');
    setVal('adv-r-upper-type', r.advRUpperType || '');
    setVal('adv-r-upper-phase', r.advRUpperPhase || '');
    setVal('adv-r-middle-type', r.advRMiddleType || '');
    setVal('adv-r-middle-phase', r.advRMiddlePhase || '');
    setVal('adv-r-lower-type', r.advRLowerType || '');
    setVal('adv-r-lower-phase', r.advRLowerPhase || '');
    setVal('adv-l-upper-type', r.advLUpperType || '');
    setVal('adv-l-upper-phase', r.advLUpperPhase || '');
    setVal('adv-l-lower-type', r.advLLowerType || '');
    setVal('adv-l-lower-phase', r.advLLowerPhase || '');
    setVal('body-edema', r.bodyEdema || '');
    setVal('body-heart-murmur', r.bodyHeartMurmur || '');
    setVal('body-status-note', r.bodyStatusNote || '');

    setCheckboxes('excretion', r.excretion || []);
    setVal('stool-info', r.stoolInfo || '');
    setVal('urine-info', r.urineInfo || '');
    setChk('blood-stool', !!r.bloodStool);
    setChk('blood-urine', !!r.bloodUrine);
    setVal('excretion-note', r.excretionNote || '');

    setCheckboxes('mealType', r.mealType || []);
    setVal('meal-appetite', r.mealAppetite || '');
    setVal('meal-content', r.mealContent || '');
    setVal('meal-intake', r.mealIntake || '');
    setVal('water-intake', r.waterIntake || '');
    setVal('meal-note', r.mealNote || '');

    setChk('med-check', !!r.medCheck);
    setCheckboxes('mobility', r.mobility || []);
    setCheckboxes('grooming', r.grooming || []);
    setVal('care1-note', r.care1Note || '');

    setCheckboxes('care2', r.care2 || []);
    setVal('care2-note', r.care2Note || '');

    setCheckboxes('care3', r.care3 || []);
    setVal('care3-note', r.care3Note || '');

    setCheckboxes('life', r.life || []);
    setVal('shop-deposit', r.shopDeposit || '');
    setVal('shop-spent', r.shopSpent || '');
    setVal('shop-change', r.shopChange || '');
    setVal('life-note', r.lifeNote || '');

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

    setVal('detail-report', r.detailReport || '');
    setCheckboxes('exitCheck', r.exitCheck || []);
    setVal('family-msg', r.familyMsg || '');
    setVal('handover-msg', r.handoverMsg || '');
    setVal('condition-status', r.conditionStatus || '安定');
    setVal('importance-level', r.importanceLevel || '1');

    setVal('kango-resp-rate', r.kangoRespRate || '');
    setVal('kango-resp-note', r.kangoRespNote || '');
    setVal('kango-skin', r.kangoSkin || '');
    setVal('kango-pain', r.kangoPain || '');
    setVal('kango-bs', r.kangoBs || '');
    setVal('kango-bs-time', r.kangoBsTime || '');
    setVal('kango-sleep', r.kangoSleep || '');
    setVal('kango-foley-vol', r.kangoFoleyVol || '');
    setVal('kango-foley-state', r.kangoFoleyState || '');
    setCheckboxes('kangoCare', r.kangoCare || []);
    setVal('kango-care-detail', r.kangoCareDetail || '');
    setVal('riha-count', r.rihaCount || '');
    setCheckboxes('rihaItems', r.rihaItems || []);
    setVal('riha-note', r.rihaNote || '');
    setVal('seishin-place', r.seishinPlace || '');
    setVal('seishin-next-date', r.seishinNextDate || '');
    setVal('seishin-life', r.seishinLife || '');
    setVal('seishin-mental', r.seishinMental || '');
    setVal('seishin-care', r.seishinCare || '');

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
      id: getVal('record-id') || `rec_${Date.now()}`,
      status,
      updatedAt: new Date().toISOString(),
      userName: userNameEl.value.trim(),
      staffNames: getVal('staff-names').trim(),
      serviceDate: getVal('service-date'),
      startTime: getVal('start-time'),
      endTime: getVal('end-time'),
      recordType: getVal('record-type'),
      billingType: getRadio('billingType'),
      actualInTime: getVal('actual-in-time'),
      actualOutTime: getVal('actual-out-time'),
      serviceCodeMain: getVal('service-code-main').trim(),
      serviceCodeAdd: getVal('service-code-add').trim(),

      precheck: getCheckboxes('precheck'),
      lastDefecationDate: getVal('last-defecation-date'),
      travelTime: getVal('travel-time'),
      travelDistance: getVal('travel-distance'),
      precheckNote: getVal('precheck-note'),

      vitalTemp: getVal('vital-temp'),
      vitalPulse: getVal('vital-pulse'),
      vitalArrhythmia: getChk('vital-arrhythmia'),
      vitalBpHigh: getVal('vital-bp-high'),
      vitalBpLow: getVal('vital-bp-low'),
      vitalSpo2: getVal('vital-spo2'),
      vitalReTemp: getVal('vital-re-temp'),
      vitalRePulse: getVal('vital-re-pulse'),
      vitalReArrhythmia: getChk('vital-re-arrhythmia'),
      vitalReBpHigh: getVal('vital-re-bp-high'),
      vitalReBpLow: getVal('vital-re-bp-low'),
      vitalReSpo2: getVal('vital-re-spo2'),
      bodyHeight: getVal('body-height'),
      bodyWeight: getVal('body-weight'),
      vitalNote: getVal('vital-note'),

      bodyRespRate: getVal('body-resp-rate'),
      bodyRespState: getVal('body-resp-state'),
      bodyWheeze: getVal('body-wheeze'),
      bodyCoughType: getVal('body-cough-type'),
      bodyCough: getVal('body-cough'),
      bodySputumType: getVal('body-sputum-type'),
      bodySputum: getVal('body-sputum'),
      bodyBreathR: getVal('body-breath-r'),
      bodyBreathL: getVal('body-breath-l'),
      advRUpperType: getVal('adv-r-upper-type'),
      advRUpperPhase: getVal('adv-r-upper-phase'),
      advRMiddleType: getVal('adv-r-middle-type'),
      advRMiddlePhase: getVal('adv-r-middle-phase'),
      advRLowerType: getVal('adv-r-lower-type'),
      advRLowerPhase: getVal('adv-r-lower-phase'),
      advLUpperType: getVal('adv-l-upper-type'),
      advLUpperPhase: getVal('adv-l-upper-phase'),
      advLLowerType: getVal('adv-l-lower-type'),
      advLLowerPhase: getVal('adv-l-lower-phase'),
      bodyEdema: getVal('body-edema'),
      bodyHeartMurmur: getVal('body-heart-murmur'),
      bodyStatusNote: getVal('body-status-note'),

      excretion: getCheckboxes('excretion'),
      stoolInfo: getVal('stool-info'),
      urineInfo: getVal('urine-info'),
      bloodStool: getChk('blood-stool'),
      bloodUrine: getChk('blood-urine'),
      excretionNote: getVal('excretion-note'),

      mealType: getCheckboxes('mealType'),
      mealAppetite: getVal('meal-appetite'),
      mealContent: getVal('meal-content'),
      mealIntake: getVal('meal-intake'),
      waterIntake: getVal('water-intake'),
      mealNote: getVal('meal-note'),

      medCheck: getChk('med-check'),
      mobility: getCheckboxes('mobility'),
      grooming: getCheckboxes('grooming'),
      care1Note: getVal('care1-note'),

      care2: getCheckboxes('care2'),
      care2Note: getVal('care2-note'),

      care3: getCheckboxes('care3'),
      care3Note: getVal('care3-note'),

      life: getCheckboxes('life'),
      shopDeposit: getVal('shop-deposit'),
      shopSpent: getVal('shop-spent'),
      shopChange: getVal('shop-change'),
      lifeNote: getVal('life-note'),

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

      detailReport: getVal('detail-report'),
      exitCheck: getCheckboxes('exitCheck'),
      familyMsg: getVal('family-msg'),
      handoverMsg: getVal('handover-msg'),
      conditionStatus: getVal('condition-status'),
      importanceLevel: getVal('importance-level'),

      kangoRespRate: getVal('kango-resp-rate'),
      kangoRespNote: getVal('kango-resp-note'),
      kangoSkin: getVal('kango-skin'),
      kangoPain: getVal('kango-pain'),
      kangoBs: getVal('kango-bs'),
      kangoBsTime: getVal('kango-bs-time'),
      kangoSleep: getVal('kango-sleep'),
      kangoFoleyVol: getVal('kango-foley-vol'),
      kangoFoleyState: getVal('kango-foley-state'),
      kangoCare: getCheckboxes('kangoCare'),
      kangoCareDetail: getVal('kango-care-detail'),
      rihaCount: getVal('riha-count'),
      rihaItems: getCheckboxes('rihaItems'),
      rihaNote: getVal('riha-note'),
      seishinPlace: getVal('seishin-place'),
      seishinNextDate: getVal('seishin-next-date'),
      seishinLife: getVal('seishin-life'),
      seishinMental: getVal('seishin-mental'),
      seishinCare: getVal('seishin-care'),
    };
  }

  function saveForm(status) {
    if (!userNameEl.value.trim() || !getVal('service-date')) {
      alert('利用者名と提供日は必須です。');
      return;
    }
    const data = collectFormData(status);
    const idx = records.findIndex(r => r.id === data.id);
    if (idx >= 0) records[idx] = data;
    else records.push(data);

    setVal('record-id', data.id);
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

  function exportJSON() {
    const payload = {
      exportedAt: new Date().toISOString(),
      records,
      users,
      masters
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaigo_backup_${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON() {
    const fileInput = document.getElementById('json-import-file');
    const file = fileInput?.files[0];
    if (!file) {
      alert('JSONファイルを選択してください。');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        let addedRec = 0, updatedRec = 0, addedUser = 0;

        if (Array.isArray(data.records)) {
          data.records.forEach(inc => {
            if (!inc || !inc.id) return;
            const idx = records.findIndex(r => r.id === inc.id);
            if (idx === -1) {
              records.push(inc);
              addedRec++;
            } else if ((inc.updatedAt || '') > (records[idx].updatedAt || '')) {
              records[idx] = inc;
              updatedRec++;
            }
          });
          saveRecords();
        }

        if (Array.isArray(data.users)) {
          data.users.forEach(u => {
            if (u && u.name && !users.some(ex => ex.name === u.name)) {
              users.push(u);
              addedUser++;
            }
          });
          saveUsers();
          renderUserSelect();
          renderImportedUsersInfo();
        }

        if (data.masters && typeof data.masters === 'object') {
          Object.keys(data.masters).forEach(k => {
            if (Array.isArray(data.masters[k])) {
              if (!Array.isArray(masters[k])) masters[k] = [];
              data.masters[k].forEach(opt => {
                if (!masters[k].includes(opt)) masters[k].push(opt);
              });
            }
          });
          saveMasters();
          renderAllMasterSelects();
          renderMasterManager();
        }

        renderRecordList();
        fileInput.value = '';
        alert(`マージが完了しました！\n・新規記録追加: ${addedRec}件\n・記録更新: ${updatedRec}件\n・利用者追加: ${addedUser}名\n・プルダウン設定: 反映済`);
      } catch {
        alert('JSONファイルの読み込みに失敗しました。正しいバックアップファイルか確認してください。');
      }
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
