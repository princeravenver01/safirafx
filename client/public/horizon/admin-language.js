(() => {
  const locale = document.querySelector('#admin-language');
  if(!locale)return;
  const languages = ['zh-Hans','ko','ja','ms','ar'];
  const translations = new Map(`
Safira Administration|Safira 管理后台|Safira 관리|Safira 管理|Pentadbiran Safira
Overview|总览|개요|概要|Gambaran keseluruhan
Managed Investors|投资者管理|투자자 관리|投資家管理|Pengurusan pelabur
Managed investors|投资者管理|투자자 관리|投資家管理|Pengurusan pelabur
Sample Investors|示例投资者|예시 투자자|サンプル投資家|Contoh pelabur
Daily P&L|每日损益|일일 손익|日次損益|Untung rugi harian
Fund Wallet|资金钱包|자금 지갑|資金ウォレット|Dompet dana
Commissions|佣金|수수료|コミッション|Komisen
Deposits|存款|입금|入金|Deposit
Withdrawals|提现|출금|出金|Pengeluaran
Roles & Access|角色与权限|역할 및 권한|ロールとアクセス|Peranan dan akses
Audit Log|审计日志|감사 로그|監査ログ|Log audit
Language|语言|언어|言語|Bahasa
Preview as|预览角色|미리보기 역할|プレビューするロール|Pratonton sebagai
Pending approvals|待审批事项|승인 대기|承認待ち|Kelulusan belum selesai
Daily P&L batches|每日损益批次|일일 손익 배치|日次損益バッチ|Kelompok untung rugi harian
Fund transfers|资金划转|자금 이체|資金振替|Pindahan dana
Operations|运营|운영|運用|Operasi
Investors|投资者|투자자|投資家|Pelabur
Blocked investors|已封禁投资者|차단된 투자자|ブロック済みの投資家|Pelabur disekat
Active terminals|活跃终端|활성 터미널|稼働中のターミナル|Terminal aktif
Pending deposits|待处理存款|대기 중인 입금|処理待ちの入金|Deposit belum selesai
Name|姓名|이름|氏名|Nama
Email|电子邮件|이메일|メールアドレス|E-mel
Phone|电话号码|전화번호|電話番号|Telefon
Plan|方案|요금제|プラン|Pelan
Account status|账户状态|계정 상태|アカウント状態|Status akaun
Actions|操作|작업|操作|Tindakan
Action|操作|작업|操作|Tindakan
Free|免费|무료|無料|Percuma
Active|活跃|활성|有効|Aktif
Available|可用|사용 가능|利用可能|Tersedia
Blocked|已封禁|차단됨|ブロック済み|Disekat
Enabled|已启用|활성화됨|有効|Didayakan
Disabled|已禁用|비활성화됨|無効|Dinyahdayakan
Create free account|创建免费账户|무료 계정 만들기|無料アカウントを作成|Cipta akaun percuma
Show all accounts|显示所有账户|모든 계정 표시|すべてのアカウントを表示|Tunjukkan semua akaun
Show active terminals|显示有活跃终端的账户|활성 터미널 계정 표시|稼働中のターミナルがあるアカウントを表示|Tunjukkan akaun dengan terminal aktif
Block account|封禁账户|계정 차단|アカウントをブロック|Sekat akaun
Unblock account|解封账户|계정 차단 해제|アカウントのブロックを解除|Nyahsekat akaun
Disable withdrawals|禁用提现|출금 비활성화|出金を無効化|Nyahdayakan pengeluaran
Enable withdrawals|启用提现|출금 활성화|出金を有効化|Dayakan pengeluaran
Enable free terminal|启用免费终端|무료 터미널 활성화|無料ターミナルを有効化|Dayakan terminal percuma
Disable free terminal|禁用免费终端|무료 터미널 비활성화|無料ターミナルを無効化|Nyahdayakan terminal percuma
Terminal slot (1–3)|终端槽位（1–3）|터미널 슬롯 (1–3)|ターミナルスロット（1–3）|Slot terminal (1–3)
Reason|原因|사유|理由|Sebab
Save|保存|저장|保存|Simpan
Confirm|确认|확인|確認|Sahkan
Status|状态|상태|状態|Status
Pending Approval|待审批|승인 대기|承認待ち|Menunggu kelulusan
Pending Confirmation|待确认|확인 대기|確認待ち|Menunggu pengesahan
Confirmed|已确认|확인됨|確認済み|Disahkan
Approved|已批准|승인됨|承認済み|Diluluskan
Rejected|已拒绝|거부됨|却下済み|Ditolak
Completed|已完成|완료됨|完了|Selesai
Flagged|已标记|표시됨|フラグ付き|Ditandakan
Posted|已入账|반영됨|計上済み|Direkodkan
Draft|草稿|초안|下書き|Draf
Reference|参考编号|참조 번호|参照番号|Rujukan
Amount|金额|금액|金額|Amaun
Assigned manager|指定经理|담당 매니저|担当マネージャー|Pengurus yang ditugaskan
Date (SGT)|日期（新加坡时间）|날짜 (싱가포르 시간)|日付（シンガポール時間）|Tarikh (waktu Singapura)
Review|审核|검토|確認|Semak
Approve|批准|승인|承認|Luluskan
Reject|拒绝|거부|却下|Tolak
View|查看|보기|表示|Lihat
Network|网络|네트워크|ネットワーク|Rangkaian
Funding method|资金方式|입금 방법|資金調達方法|Kaedah pembiayaan
Invite staff|邀请员工|직원 초대|スタッフを招待|Jemput kakitangan
Create role|创建角色|역할 만들기|ロールを作成|Cipta peranan
Edit permissions|编辑权限|권한 편집|権限を編集|Edit kebenaran
Revoke access|撤销权限|접근 권한 취소|アクセス権を取り消す|Batalkan akses
No matching records|没有符合条件的记录|일치하는 기록 없음|該当する記録はありません|Tiada rekod yang sepadan
Loading investor records…|正在加载投资者记录…|투자자 기록을 불러오는 중…|投資家記録を読み込み中…|Memuatkan rekod pelabur…
Managed Investors saves account records. Other modules use sample data and reset on reload.|投资者管理保存账户记录。其他模块使用示例数据，重新加载后重置。|투자자 관리는 계정 기록을 저장합니다. 다른 모듈은 예시 데이터를 사용하며 새로고침하면 초기화됩니다.|投資家管理はアカウント記録を保存します。他のモジュールはサンプルデータを使用し、再読み込み時にリセットされます。|Pengurusan pelabur menyimpan rekod akaun. Modul lain menggunakan data contoh dan ditetapkan semula apabila halaman dimuat semula.
Free accounts have no funded balance. Withdrawal controls are saved here for payout integrations.|免费账户没有已注资余额。提现设置保存在此，供付款系统集成使用。|무료 계정에는 입금된 잔액이 없습니다. 출금 설정은 지급 시스템 연동을 위해 여기에 저장됩니다.|無料アカウントに入金済み残高はありません。出金設定は支払いシステムとの連携用に保存されます。|Akaun percuma tiada baki dibiayai. Tetapan pengeluaran disimpan di sini untuk penyepaduan pembayaran.
Markets|市场|시장|マーケット|Pasaran
AI Trading Lab|AI 交易实验室|AI 트레이딩 랩|AI トレードラボ|Makmal Dagangan AI
Trading Lab|交易实验室|트레이딩 랩|トレードラボ|Makmal Dagangan
Hedging|对冲|헤징|ヘッジ|Lindung nilai
Arbitrage|套利|차익거래|裁定取引|Arbitraj
Investor Dashboard|投资者面板|투자자 대시보드|投資家ダッシュボード|Papan pemuka pelabur
Dashboard|仪表板|대시보드|ダッシュボード|Papan pemuka
Trading intelligence.|智能交易。|거래 인텔리전스.|取引インテリジェンス。|Risikan dagangan.
Across markets.|覆盖多元市场。|여러 시장을 한 곳에서.|複数市場を横断。|Merentasi pasaran.
Explore crypto, gold, indices, and stocks with AI-assisted analysis.|借助 AI 分析探索加密货币、黄金、指数和股票。|AI 분석으로 암호화폐, 금, 지수, 주식을 살펴보세요.|AI 分析で暗号資産、金、指数、株式を確認できます。|Terokai kripto, emas, indeks dan saham dengan analisis berbantukan AI.
Explore Trading Lab|探索交易实验室|트레이딩 랩 살펴보기|トレードラボを見る|Terokai Makmal Dagangan
Browse Markets|浏览市场|시장 둘러보기|マーケットを見る|Layari pasaran
Four markets. One workspace.|四大市场，一个工作区。|네 가지 시장, 하나의 작업 공간.|4つの市場を一つの画面で。|Empat pasaran dalam satu ruang kerja.
Crypto|加密货币|암호화폐|暗号資産|Kripto
Gold|黄金|금|金|Emas
Indices|指数|지수|指数|Indeks
Stocks|股票|주식|株式|Saham
Watchlist|自选列表|관심 목록|ウォッチリスト|Senarai pantau
Cross-exchange arbitrage|跨交易所套利|거래소 간 차익거래|取引所間裁定取引|Arbitraj merentas bursa
Long futures hedge|期货多头对冲|선물 매수 헤지|先物買いヘッジ|Lindung nilai niaga hadapan beli
Short futures hedge|期货空头对冲|선물 매도 헤지|先物売りヘッジ|Lindung nilai niaga hadapan jual
Risk & Disclaimer|风险与免责声明|위험 및 면책 고지|リスクと免責事項|Risiko dan penafian
Terms of Use|使用条款|이용 약관|利用規約|Terma penggunaan
Privacy Policy|隐私政策|개인정보 처리방침|プライバシーポリシー|Dasar privasi
Trading Terminals|交易终端|거래 터미널|取引ターミナル|Terminal dagangan
Trade History|交易记录|거래 내역|取引履歴|Sejarah dagangan
Profile & Security|个人资料与安全|프로필 및 보안|プロフィールとセキュリティ|Profil dan keselamatan
Available Balance|可用余额|사용 가능 잔액|利用可能残高|Baki tersedia
Terminal Fund|终端资金|터미널 자금|ターミナル資金|Dana terminal
Daily Trading P&L|每日交易损益|일일 거래 손익|日次取引損益|Untung rugi dagangan harian
Daily Performance|每日表现|일일 성과|日次パフォーマンス|Prestasi harian
Capital in Trading|交易本金|거래 원금|取引元本|Modal dagangan
Withdraw|提现|출금|出金|Keluarkan
Deposit Crypto|加密货币入金|암호화폐 입금|暗号資産を入金|Deposit kripto
From Available Balance|从可用余额转入|사용 가능 잔액에서 이체|利用可能残高から振替|Pindah daripada baki tersedia
Send by UID|按 UID 转账|UID로 송금|UIDで送金|Hantar melalui UID
Sign in to Safira|登录 Safira|Safira에 로그인|Safira にログイン|Log masuk ke Safira
Loading account…|正在加载账户…|계정을 불러오는 중…|アカウントを読み込み中…|Memuatkan akaun…
Account connected|账户已连接|계정 연결됨|アカウント接続済み|Akaun disambungkan
Sign in to view your account.|登录后查看账户。|계정을 보려면 로그인하세요.|アカウントを見るにはログインしてください。|Log masuk untuk melihat akaun anda.
Sign in with an assigned Safira account to manage this terminal.|使用已分配的 Safira 账户登录以管理此终端。|등록된 Safira 계정으로 로그인하여 이 터미널을 관리하세요.|割り当て済みの Safira アカウントでログインしてターミナルを管理してください。|Log masuk dengan akaun Safira yang ditetapkan untuk mengurus terminal ini.
Add Funds|增加资金|자금 추가|資金を追加|Tambah dana
Details|详情|상세 정보|詳細|Butiran
Rename|重命名|이름 변경|名前を変更|Namakan semula
Open Calculator|打开计算器|계산기 열기|計算機を開く|Buka kalkulator
Funding calculator|资金计算器|자금 계산기|資金計算機|Kalkulator pendanaan
Funding amount (USD)|资金金额（美元）|자금 금액 (USD)|資金額（USD）|Amaun pendanaan (USD)
Period|期间|기간|期間|Tempoh
Weekly · 5 trading days|每周 · 5 个交易日|주간 · 거래일 5일|週間 · 取引日5日|Mingguan · 5 hari dagangan
Monthly · 22 trading days|每月 · 22 个交易日|월간 · 거래일 22일|月間 · 取引日22日|Bulanan · 22 hari dagangan
Calculate estimate|计算估算值|예상치 계산|概算を計算|Kira anggaran
Funding tiers|资金等级|자금 등급|資金ティア|Tahap pendanaan
Minimum capital|最低本金|최소 원금|最低元本|Modal minimum
Daily calculation rate|每日计算费率|일일 계산율|日次計算率|Kadar pengiraan harian
Projected eligible capital|预计合格本金|예상 적격 원금|見込み対象元本|Anggaran modal layak
Daily tier rate|每日等级费率|일일 등급 요율|日次ティア率|Kadar tahap harian
Next tier|下一等级|다음 등급|次のティア|Tahap seterusnya
Highest Tier|最高等级|최고 등급|最高ティア|Tahap tertinggi
Estimated per trading day|每交易日估算|거래일당 예상치|取引日ごとの概算|Anggaran sehari dagangan
Terminal Trading Activity|终端交易活动|터미널 거래 활동|ターミナル取引履歴|Aktiviti dagangan terminal
Live exchange quotes|交易所实时行情|거래소 실시간 시세|取引所のリアルタイム気配値|Sebut harga bursa langsung
Download Excel|下载 Excel|Excel 다운로드|Excel をダウンロード|Muat turun Excel
Change Password|修改密码|비밀번호 변경|パスワード変更|Tukar kata laluan
No reconciled trading results available.|暂无已核对的交易结果。|대사가 완료된 거래 결과가 없습니다.|照合済みの取引結果はありません。|Tiada hasil dagangan yang telah diselaraskan.
No executed trades available.|暂无已成交交易。|체결된 거래가 없습니다.|約定済み取引はありません。|Tiada dagangan yang telah dilaksanakan.
`.trim().split('\n').map(line => {
    const [key,...values]=line.split('|');
    return [key,values];
  }));

  const arabic = {
    'Language':'اللغة','Markets':'الأسواق','AI Trading Lab':'مختبر التداول بالذكاء الاصطناعي',
    'Trading Lab':'مختبر التداول','Hedging':'التحوط','Arbitrage':'المراجحة',
    'Investor Dashboard':'لوحة المستثمر','Dashboard':'لوحة التحكم','Overview':'نظرة عامة',
    'Trading intelligence.':'ذكاء التداول.','Across markets.':'عبر مختلف الأسواق.',
    'Explore crypto, gold, indices, and stocks with AI-assisted analysis.':'استكشف العملات المشفرة والذهب والمؤشرات والأسهم بتحليل مدعوم بالذكاء الاصطناعي.',
    'Explore Trading Lab':'استكشف مختبر التداول','Browse Markets':'تصفح الأسواق',
    'Four markets. One workspace.':'أربعة أسواق، مساحة عمل واحدة.',
    'Crypto':'العملات المشفرة','Gold':'الذهب','Indices':'المؤشرات','Stocks':'الأسهم','Watchlist':'قائمة المتابعة',
    'Cross-exchange arbitrage':'المراجحة بين منصات التداول','Long futures hedge':'التحوط بشراء العقود الآجلة',
    'Short futures hedge':'التحوط ببيع العقود الآجلة','Trading Terminals':'محطات التداول',
    'Trade History':'سجل التداول','Profile & Security':'الملف الشخصي والأمان',
    'Available Balance':'الرصيد المتاح','Terminal Fund':'رصيد المحطة','Daily Trading P&L':'الربح والخسارة اليومية',
    'Daily Performance':'الأداء اليومي','Capital in Trading':'رأس المال في التداول',
    'Withdraw':'سحب','Deposit Crypto':'إيداع عملة مشفرة','From Available Balance':'من الرصيد المتاح',
    'Send by UID':'إرسال بمعرّف المستخدم','Sign in to Safira':'تسجيل الدخول إلى Safira',
    'Sign in to view your account.':'سجّل الدخول لعرض حسابك.',
    'No Safira account is assigned to this sign-in.':'لا يوجد حساب Safira مرتبط ببيانات تسجيل الدخول هذه.',
    'Sign in with an assigned Safira account to manage this terminal.':'سجّل الدخول بحساب Safira مرتبط لإدارة هذه المحطة.',
    'Loading account…':'جارٍ تحميل الحساب…','Account connected':'الحساب متصل',
    'Add Funds':'إضافة أموال','Details':'التفاصيل','Rename':'إعادة التسمية','Open Calculator':'فتح الحاسبة',
    'Funding calculator':'حاسبة التمويل','Funding amount (USD)':'مبلغ التمويل (بالدولار)',
    'Period':'الفترة','Weekly · 5 trading days':'أسبوعي · ٥ أيام تداول',
    'Monthly · 22 trading days':'شهري · ٢٢ يوم تداول','Calculate estimate':'حساب التقدير',
    'Funding tiers':'شرائح التمويل','Minimum capital':'الحد الأدنى لرأس المال',
    'Daily calculation rate':'معدل الحساب اليومي','Projected eligible capital':'رأس المال المؤهل المتوقع',
    'Daily tier rate':'معدل الشريحة اليومي','Next tier':'الشريحة التالية','Highest Tier':'أعلى شريحة',
    'Estimated per trading day':'التقدير لكل يوم تداول','Terminal Trading Activity':'نشاط تداول المحطات',
    'Live exchange quotes':'أسعار المنصات المباشرة','Download Excel':'تنزيل Excel',
    'Risk & Disclaimer':'المخاطر وإخلاء المسؤولية','Terms of Use':'شروط الاستخدام',
    'Privacy Policy':'سياسة الخصوصية','Change Password':'تغيير كلمة المرور',
    'No reconciled trading results available.':'لا تتوفر نتائج تداول تمت مطابقتها.',
    'Managed Investors':'إدارة المستثمرين','Managed investors':'إدارة المستثمرين','Daily P&L':'الربح والخسارة اليومية',
    'Fund Wallet':'محفظة التمويل','Commissions':'العمولات','Deposits':'الإيداعات','Withdrawals':'السحوبات',
    'Roles & Access':'الأدوار والصلاحيات','Audit Log':'سجل التدقيق','Pending approvals':'الموافقات المعلقة',
    'Operations':'العمليات','Investors':'المستثمرون','Name':'الاسم','Email':'البريد الإلكتروني',
    'Phone':'الهاتف','Actions':'الإجراءات','Active':'نشط','Available':'متاح','Blocked':'محظور',
    'Enabled':'مفعّل','Disabled':'معطّل','Create free account':'إنشاء حساب مجاني','Save':'حفظ'
  };
  for (const [key,value] of Object.entries(arabic)) {
    const entries=translations.get(key)??[];
    entries[4]=value;
    translations.set(key,entries);
  }

  const originals = new WeakMap();
  const text = (value) => {
    const index=languages.indexOf(locale.value);
    const exact=translations.get(value)?.[index];
    if(exact)return exact;
    const split=value.indexOf(' · ');
    if(split>=0) {
      const prefix=translations.get(value.slice(0,split))?.[index];
      if(prefix)return prefix+value.slice(split);
    }
    return value;
  };

  function translate(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent=node.parentElement;
      if(!parent || parent.closest('script,style,#admin-language'))return;
      const prior=originals.get(node);
      const original=prior && node.data===prior.display ? prior.original : node.data;
      const clean=original.trim();
      if(!clean)return;
      const display=original.replace(clean,text(clean));
      if(parent.matches('option') && !parent.hasAttribute('value'))parent.value=clean;
      originals.set(node,{original,display});
      if(node.data!==display)node.data=display;
      return;
    }
    for(const child of node.childNodes)translate(child);
  }

  function apply() {
    document.documentElement.lang=locale.value;
    document.documentElement.dir=locale.value==='ar'?'rtl':'ltr';
    translate(document.body);
  }
  try {
    const saved=localStorage.getItem('phvault-admin-language');
    if(languages.includes(saved))locale.value=saved;
  } catch { /* Language selection still works without browser storage. */ }
  locale.addEventListener('change',()=>{
    try {localStorage.setItem('phvault-admin-language',locale.value);} catch { /* Session-only preference. */ }
    apply();
  });
  apply();
  new MutationObserver(records=>{
    for(const record of records) {
      if(record.type==='characterData')translate(record.target);
      else for(const node of record.addedNodes)translate(node);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
