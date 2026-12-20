/* 技能库 (/mediastack/) 的渲染逻辑。
 * 数据来自页面里的一行 `window.MS_DATA = {{ site.data.mediastack | jsonify }}`，
 * 这里不再出现任何字面量数据；分组定义随数据一起下发。 */
(function () {
    'use strict';
    var DATA = window.MS_DATA;
    if (!DATA || !DATA.items || !DATA.groups) return;

    var G = DATA.groups;
    var D = DATA.items;
    var GI = {};
    G.forEach(function (g, i) { GI[g.slug] = i; });

    var TYPE = { skill: 'Agent Skill', frame: '工作流框架', tool: '配套工具', mcp: 'MCP Server', cfg: '规则文件' };
    var TIER = { green: ['开箱即用', 'is-ok'], amber: ['需 key / 依赖', 'is-key'] };
    /* 头条数字只给量级，分析用数字保持精确 */
    var NP = Math.floor(D.length / 10) * 10 + '+';
    var CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

    /* ---------- 工具 ---------- */
    function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function gh(n) { return 'https://github.com/' + n; }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function byName(n) { for (var i = 0; i < D.length; i++) { if (D[i].n === n) return D[i]; } return null; }
    function cnNum(n) { return CN[n] || String(n); }
    function tierBadge(x) { return '<span class="ms-badge ' + TIER[x.tier][1] + '">' + TIER[x.tier][0] + '</span>'; }
    function permissive(lic) { return lic === 'MIT' || lic === 'Apache-2.0'; }

    /* ---------- 统计（全部由数据实时算出） ---------- */
    var gStat = G.map(function (g) {
        var sub = D.filter(function (x) { return x.c === g.slug; });
        return {
            n: sub.length,
            ok: sub.filter(function (x) { return x.tier === 'green'; }).length,
            picks: sub.filter(function (x) { return x.pick; })
        };
    });
    var nGreen = D.filter(function (x) { return x.tier === 'green'; }).length;
    var nZh = D.filter(function (x) { return x.zh; }).length;
    var nPick = D.filter(function (x) { return x.pick; }).length;
    var now = new Date();
    /* 只算最近三个自然月（含当月）；u 只精确到月，宁可少算也不多报 */
    var cut = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    var nFresh = D.filter(function (x) {
        var p = (x.u || '').split('-');
        return p.length === 2 && new Date(+p[0], +p[1] - 1, 1) >= cut;
    }).length;

    function put(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }
    put('msHeroTotal', NP);
    put('msFactGroups', String(G.length));
    put('msFactPicks', String(nPick));
    put('msLive', NP + ' 个技能已收录');
    put('msGroupsNum', G.length + ' 个方向 · ' + NP + ' 个技能');
    put('msGroupsTitle', cnNum(G.length) + '个方向');
    put('msLibTotal', NP + ' 个技能');
    put('msFootTotal', NP);
    put('msFootGroups', String(G.length));

    /* ---------- Hero：方向分布 ---------- */
    var maxN = Math.max.apply(null, gStat.map(function (s) { return s.n; }));
    document.getElementById('msDist').innerHTML = G.map(function (g, i) {
        return '<button class="ms-dist" type="button" data-c="' + g.slug + '" title="查看「' + esc(g.name) + '」的 ' + gStat[i].n + ' 个技能">' +
            '<span class="i">' + pad2(i + 1) + '</span><span class="n">' + esc(g.name) + '</span>' +
            '<span class="b"><i style="width:' + Math.round(gStat[i].n / maxN * 100) + '%"></i></span>' +
            '<span class="c">' + gStat[i].n + '</span></button>';
    }).join('');

    /* ---------- KPI ---------- */
    var KPIS = [
        { l: '收录技能', n: NP, d: G.length + ' 个方向，逐条核验', c: 'var(--accent)' },
        { l: '开箱即用', n: nGreen, d: '无需 key，也无需额外环境', c: 'var(--success)' },
        { l: '需 key 或依赖', n: D.length - nGreen, d: '装之前看一眼备注', c: 'var(--warning)' },
        { l: '近三个月有更新', n: nFresh, d: '其余是稳定或不可替代的', c: 'var(--accent)' },
        { l: '中文原生', n: nZh, d: '中文语境直接可用', c: 'var(--accent)' }
    ];
    document.getElementById('msKpis').innerHTML = KPIS.map(function (k) {
        return '<div class="ms-kpi" style="--kc:' + k.c + '"><div class="l">' + k.l + '</div>' +
            '<div class="n">' + k.n + '</div><div class="d">' + k.d + '</div></div>';
    }).join('');

    /* ---------- 分组总览 ---------- */
    document.getElementById('msGroupGrid').innerHTML = G.map(function (g, i) {
        var s = gStat[i];
        var okW = s.n ? Math.round(s.ok / s.n * 100) : 0;
        var reps = s.picks.slice(0, 3).map(function (x) {
            return '<a href="' + gh(x.n) + '" target="_blank" rel="noopener">' + esc(x.n) + '</a>';
        }).join(' · ');
        return '<article class="ms-gcard">' +
            '<div class="ms-gcard-top"><span class="idx">' + pad2(i + 1) + '</span><h3>' + esc(g.name) + '</h3><span class="cnt">' + s.n + ' 个</span></div>' +
            '<span class="ms-gcard-en">' + esc(g.en) + '</span>' +
            '<p class="ms-gcard-lead">' + esc(g.lead) + '</p>' +
            '<div class="ms-meter" aria-hidden="true"><i class="ok" style="width:' + okW + '%"></i><i class="key" style="width:' + (100 - okW) + '%"></i></div>' +
            '<p class="ms-meter-note">开箱即用 ' + s.ok + ' · 需 key 或依赖 ' + (s.n - s.ok) + ' · 首选 ' + s.picks.length + '</p>' +
            '<p class="ms-gcard-reps"><b>首选</b>　' + reps + '</p>' +
            '<button class="ms-gbtn" type="button" data-c="' + g.slug + '"><span>查看本组 ' + s.n + ' 个</span><span aria-hidden="true">→</span></button>' +
            '</article>';
    }).join('');

    /* ---------- 入门路线：按目标给组合（编辑内容，引用数据里的条目） ---------- */
    var PATHS = [
        { t: '第一次装技能', d: '不配 key、不装依赖，先感受 Agent Skill 到底能帮上什么忙。', picks: [
            ['op7418/Humanizer-zh', '中文去 AI 味，纯 SKILL.md 零依赖，写东西的人最该先装的一个。'],
            ['JimLiu/baoyu-skills', '视觉四件套本地 HTML / SVG 出图，明确无需 API key。'],
            ['mattpocock/skills', '只装 grill-me 一个，就能体会需求被追问清楚再开工的差别。'],
            ['tw93/Waza', '8 个工程习惯技能，/think、/check、/write，中文直接可用。']],
          n: '技能不是装得越多越好。先拿同类的任务裸跑一次，模型本来就能稳定完成的，不必装。' },
        { t: '让 Agent 按工程纪律写代码', d: '需求先聊清楚，再规格、再计划、再 TDD，改完有审查。', picks: [
            ['mattpocock/skills', '轻量首选。grill-me 追问需求、diagnosing-bugs 排查 Bug，TDD 与 code-review 各管一段。'],
            ['obra/superpowers', '完整流程。从头脑风暴到收尾分支串成一条线，适合陌生代码库和高风险改动。'],
            ['Fission-AI/OpenSpec', '大模块先写 spec 再实现，归档后沉淀为规格库。'],
            ['OthmanAdi/planning-with-files', '三个 Markdown 文件记录计划与进度，上下文被清空后能接着干。']],
          n: '小改动走整套流程会很慢。建议先在单个仓库试用，再决定要不要全局启用。' },
        { t: '做出不像 AI 的界面', d: '先生成方向和参考，再在浏览器里复查，而不是堆几段审美提示词。', picks: [
            ['nextlevelbuilder/ui-ux-pro-max-skill', '按产品类型和行业给出配色、字体、布局与反模式，带一套可检索的设计资料。'],
            ['Leonxlnx/taste-skill', '艺术方向、参考图加真实浏览器复查，另有文案子技能。'],
            ['Nutlope/hallmark', '50 个主题、755 张开放版权照片，sloplint 专查机器痕迹。'],
            ['alchaincyf/huashu-design', '中文语境里最顺手的设计技能，一句话出六个候选再挑三个。']],
          n: '项目已有成熟组件库和设计规范时，别让技能自动推荐新色板，会和现有规则打架。' },
        { t: '把复杂的东西讲清楚', d: '架构图、知识图谱、幻灯片、一页式答页。', picks: [
            ['tt-a1i/archify', '想法、文档、代码库变成可交互的独立 HTML 图表，10 种图型。'],
            ['Graphify-Labs/graphify', '代码库连同文档、SQL、PDF 建成可查询的知识图谱，构建过程不耗模型。'],
            ['op7418/guizang-ppt-skill', '杂志风与瑞士风两套版式的 HTML 演示，带演讲者模式。'],
            ['QingYunA/answer-me-with-html', '一页 HTML 回答复杂问题，模型只写草稿，CLI 管排版。']],
          n: '要可编辑的 PPTX，看 dashi-ppt-skill（导出引擎闭源）或 huashu-design；guizang-ppt 只出 HTML。' },
        { t: '写公众号、做内容', d: '从选题、写作、去 AI 味，到排版和合规自查。', picks: [
            ['isjiamu/gzh-design-skill', 'Markdown 排成可直接粘贴的公众号 HTML，只需 Python 3。'],
            ['imraywang/wewrite', '热点、选题评分、写作、排版、草稿箱，一句话跑完整条管道。'],
            ['alchaincyf/huashu-skills', '中文选题、标题公式、口播稿，52 个技能可单装。'],
            ['JuneYaooo/self-media-compliance-review', '发布前的合规风险审核，输出五级风险和改法。']],
          n: '排版类注意许可证：gzh-design-skill 与 guizang-social-card-skill 都是 AGPL-3.0；dbskill 禁止转载再分发。' },
        { t: '剪视频、做动效', d: '口播切片、字幕配音、解说成片、动效短片。', picks: [
            ['louisedesadeleer/clipify', '长视频切短片：找高光、9:16 重构图、烧字幕，全本地无需 key。'],
            ['Agentchengfeng/chengfeng-videocut-skills', '中文口播剪辑：切口播、识别口误、成片合成。'],
            ['iart-ai/motion-skills', '动态字体、数据动画、讲解视频、竖屏短片，19 个可安装 pack。'],
            ['OpenMontageInc/OpenMontage', '调研、写稿、素材、剪辑、合成的全流程系统，零 key 可起步。']],
          n: '这一组几乎人人都要 ffmpeg。OpenMontage 是 AGPLv3；要导出剪映草稿看 video-recap-skills（需 MiMo key）。' },
        { t: '让 Agent 上网调研', d: '近三十天的社媒讨论、热榜、网页与公众号文章。', picks: [
            ['mvanhorn/last30days-skill', '30 多个源并行检索近 30 天的讨论，按互动度评分，引用可溯源。'],
            ['Panniantong/Agent-Reach', '网页、YouTube、RSS、GitHub、B站、公众号免配置即读的取数 CLI。'],
            ['sansan0/TrendRadar', '多平台热榜聚合加 AI 过滤和全渠道推送，完全不需要 cookie。'],
            ['eze-is/web-access', 'WebSearch、Fetch、curl、CDP 按场景调度，按域名积累站点经验。']],
          n: '需要登录态的那部分（小红书、抖音、X）有限流封号风险。本库不收靠登录态自动发布或抓取的项目。' },
        { t: '把知识变成自己的技能', d: '文档站、整本书、长视频，或某个人的思维方式。', picks: [
            ['yusufkaraaslan/Skill_Seekers', '文档站、仓库、PDF、视频变成 SKILL.md，带冲突检测与本地工作台。'],
            ['kangarooking/cangjie-skill', '书、长视频、播客蒸馏成多技能仓库，而不是一篇摘要。'],
            ['alchaincyf/nuwa-skill', '输入人名，蒸馏他的心智模型、决策启发式与表达方式。'],
            ['titanwings/distilly', '从聊天记录、访谈蒸馏出人物画像技能，支持增量纠正与回滚。']],
          n: '蒸馏真实人物有声誉与隐私风险；导入私人聊天记录前，想清楚对方的权益。' }
    ];

    var curPath = 0;
    document.getElementById('msPathTabs').innerHTML = PATHS.map(function (p, i) {
        return '<button class="ms-ptab' + (i === 0 ? ' is-on' : '') + '" type="button" role="tab" aria-selected="' + (i === 0) + '" data-i="' + i + '">' +
            '<span>' + esc(p.t) + '</span><span class="pn">' + pad2(i + 1) + '</span></button>';
    }).join('');
    put('msPathsNum', PATHS.length + ' 条路线');

    function renderPath(i) {
        curPath = i;
        var p = PATHS[i];
        document.querySelectorAll('.ms-ptab').forEach(function (b) {
            var on = +b.dataset.i === i;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        var h = '<h3 class="ms-pb-title">' + esc(p.t) + '</h3><p class="ms-pb-desc">' + esc(p.d) + '</p><div class="ms-pb-label">RECOMMENDED</div>';
        p.picks.forEach(function (pk, j) {
            var x = byName(pk[0]);
            h += '<div class="ms-pick"><div class="n">' + pad2(j + 1) + '</div><div class="b">' +
                '<a href="' + gh(pk[0]) + '" target="_blank" rel="noopener">' + esc(pk[0]) + '</a>' + (x ? tierBadge(x) : '') +
                '<p>' + esc(pk[1]) + '</p></div></div>';
        });
        h += '<div class="ms-pb-note"><b>提醒</b>　' + esc(p.n) + '</div>';
        document.getElementById('msPathBody').innerHTML = h;
    }
    document.getElementById('msPathTabs').addEventListener('click', function (e) {
        var b = e.target.closest('.ms-ptab');
        if (b) renderPath(+b.dataset.i);
    });
    renderPath(0);

    /* ---------- 技能库：筛选 / 搜索 / 排序 / 分组渲染 ---------- */
    var F = { cat: 'all', tier: 'all', pick: false, zh: false, sort: 'group', view: 'grid' };
    var grid = document.getElementById('msGrid');
    var qEl = document.getElementById('msQ');

    function chips(el, html) {
        el.innerHTML = html;
    }
    function renderChips() {
        chips(document.getElementById('msFCat'),
            '<button class="ms-chip' + (F.cat === 'all' ? ' is-on' : '') + '" type="button" data-f="cat" data-v="all">全部<b>' + D.length + '</b></button>' +
            G.map(function (g, i) {
                return '<button class="ms-chip' + (F.cat === g.slug ? ' is-on' : '') + '" type="button" data-f="cat" data-v="' + g.slug + '">' +
                    pad2(i + 1) + ' ' + esc(g.name) + '<b>' + gStat[i].n + '</b></button>';
            }).join(''));
        chips(document.getElementById('msFTier'),
            '<button class="ms-chip' + (F.tier === 'all' ? ' is-on' : '') + '" type="button" data-f="tier" data-v="all">成本不限</button>' +
            '<button class="ms-chip' + (F.tier === 'green' ? ' is-on' : '') + '" type="button" data-f="tier" data-v="green">开箱即用<b>' + nGreen + '</b></button>' +
            '<button class="ms-chip' + (F.tier === 'amber' ? ' is-on' : '') + '" type="button" data-f="tier" data-v="amber">需 key 或依赖<b>' + (D.length - nGreen) + '</b></button>');
        chips(document.getElementById('msFToggle'),
            '<button class="ms-chip' + (F.pick ? ' is-on' : '') + '" type="button" data-f="pick" aria-pressed="' + F.pick + '">只看首选<b>' + nPick + '</b></button>' +
            '<button class="ms-chip' + (F.zh ? ' is-on' : '') + '" type="button" data-f="zh" aria-pressed="' + F.zh + '">中文原生<b>' + nZh + '</b></button>');
    }
    document.querySelector('.ms-toolbar').addEventListener('click', function (e) {
        var b = e.target.closest('.ms-chip');
        if (!b) return;
        var f = b.dataset.f, v = b.dataset.v;
        if (f === 'pick' || f === 'zh') F[f] = !F[f]; else F[f] = v;
        renderChips();
        renderLib();
    });

    function card(x, flat, compact) {
        var name = '<div class="ms-card-name"><a href="' + gh(x.n) + '" target="_blank" rel="noopener">' + esc(x.n) + '</a><span class="ext" aria-hidden="true">↗</span></div>';
        var star = '<div class="ms-card-star"><i>★</i>' + esc(x.sl) + '<small>更新 ' + esc(x.u) + '</small></div>';
        var desc = '<div class="ms-card-desc">' + esc(x.d) + '</div>';
        var note = x.note ? '<div class="ms-card-note">' + esc(x.note) + '</div>' : '';
        var tags = '<div class="ms-card-tags">' +
            (x.pick ? '<span class="ms-badge is-pick">首选</span>' : '') + tierBadge(x) +
            (flat ? '<span class="ms-badge">' + esc(G[GI[x.c]].name) + '</span>' : '') +
            '<span class="ms-badge">' + TYPE[x.t] + '</span>' +
            (x.zh ? '<span class="ms-badge">中文</span>' : '') +
            (!permissive(x.lic) ? '<span class="ms-badge">' + esc(x.lic) + '</span>' : '') +
            '</div>';
        var inst = x.i ? '<div class="ms-card-inst">安装 <code>' + esc(x.i) + '</code></div>' : '';
        if (compact) {
            return '<div class="ms-card"><div class="main">' + name + desc + note + tags + inst + '</div><div class="side">' + star + '</div></div>';
        }
        return '<div class="ms-card"><div class="ms-card-top">' + name + star + '</div>' + desc + note + tags + inst + '</div>';
    }

    function renderLib() {
        var q = qEl.value.trim().toLowerCase();
        var list = D.filter(function (x) {
            return (F.cat === 'all' || x.c === F.cat) && (F.tier === 'all' || x.tier === F.tier) &&
                (!F.pick || x.pick) && (!F.zh || x.zh) &&
                (!q || (x.n + ' ' + x.d + ' ' + x.note + ' ' + x.lic).toLowerCase().indexOf(q) !== -1);
        });
        var flat = F.sort !== 'group';
        if (F.sort === 'stars') list = list.slice().sort(function (a, b) { return b.s - a.s; });
        else if (F.sort === 'upd') list = list.slice().sort(function (a, b) { return String(b.u).localeCompare(String(a.u)) || b.s - a.s; });

        var parts = [];
        if (F.cat !== 'all') parts.push(G[GI[F.cat]].name);
        if (F.tier !== 'all') parts.push(TIER[F.tier][0]);
        if (F.pick) parts.push('只看首选');
        if (F.zh) parts.push('中文原生');
        if (q) parts.push('搜索「' + q + '」');
        document.getElementById('msCount').textContent = list.length + ' / ' + D.length + ' 个技能' + (parts.length ? ' · ' + parts.join(' · ') : '');

        var compact = F.view === 'compact';
        grid.className = 'ms-grid' + (compact ? ' is-compact' : '');
        if (!list.length) {
            grid.innerHTML = '<div class="ms-empty">没有匹配的技能，换个筛选条件试试</div>';
            return;
        }
        var html = '';
        if (flat) {
            html = list.map(function (x) { return card(x, true, compact); }).join('');
        } else {
            G.forEach(function (g, i) {
                var sub = list.filter(function (x) { return x.c === g.slug; });
                if (!sub.length) return;
                html += '<div class="ms-ghead" id="ms-g-' + g.slug + '"><span class="idx">' + pad2(i + 1) + '</span>' +
                    '<h3>' + esc(g.name) + '</h3><span class="cnt">' + sub.length + ' 个</span>' +
                    '<p class="lead">' + esc(g.lead) + '</p></div>' +
                    sub.map(function (x) { return card(x, false, compact); }).join('');
            });
        }
        grid.innerHTML = html;
    }
    qEl.addEventListener('input', renderLib);
    document.getElementById('msSort').addEventListener('change', function (e) { F.sort = e.target.value; renderLib(); });
    document.getElementById('msView').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        F.view = b.dataset.v;
        document.querySelectorAll('#msView button').forEach(function (o) { o.classList.toggle('is-on', o === b); });
        renderLib();
    });

    /* 从分组卡、方向分布跳进技能库：应用该方向并滚到对应的分组标题 */
    function jumpTo(slug) {
        F.cat = slug;
        F.sort = 'group';
        document.getElementById('msSort').value = 'group';
        qEl.value = '';
        renderChips();
        renderLib();
        var target = document.getElementById('ms-g-' + slug);
        if (target) {
            var y = target.getBoundingClientRect().top + window.scrollY - 150;
            window.scrollTo({ top: y, behavior: 'smooth' });
        } else {
            document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
        }
    }
    [document.getElementById('msGroupGrid'), document.getElementById('msDist')].forEach(function (el) {
        el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-c]');
            if (b) jumpTo(b.dataset.c);
        });
    });
    renderChips();
    renderLib();

    /* ---------- 许可证表：只列非 MIT / Apache-2.0 的条目 ---------- */
    var LIC_HINT = [
        [/^AGPL/, '传染性协议：衍生品须开源，集成进自有系统或对外提供网络服务前要评估'],
        [/^GPL/, '分发即触发开源义务'],
        [/^CC-BY-4/, '可商用，须署名'],
        [/^CC BY-NC/, '明确禁止商业用途'],
        [/^BSL/, '个人非商用免费，任何商用需另行取得书面授权'],
        [/^自定义/, '见仓库条款：允许商用产出，禁止转载与再分发'],
        [/无 LICENSE|未声明/, '仓库没有 LICENSE 文件，使用前先向作者确认'],
        [/^MIT（/, '主体是 MIT，但名称、商标或部分素材另有约束']
    ];
    var licRows = D.filter(function (x) { return !permissive(x.lic); });
    document.getElementById('msLicSub').textContent = '共 ' + licRows.length + ' 个，其余 ' + (D.length - licRows.length) + ' 个为 MIT 或 Apache-2.0。完整条款以各仓库的 LICENSE 文件为准。';
    put('msNotesNum', licRows.length + ' 项许可证需留意');
    document.getElementById('msLicBody').innerHTML = licRows.map(function (x) {
        var hint = '';
        for (var i = 0; i < LIC_HINT.length && !hint; i++) { if (LIC_HINT[i][0].test(x.lic)) hint = LIC_HINT[i][1]; }
        return '<tr><td><a href="' + gh(x.n) + '" target="_blank" rel="noopener">' + esc(x.n) + '</a></td>' +
            '<td class="lic">' + esc(x.lic) + '</td><td class="hint">' + hint + '</td></tr>';
    }).join('');

    /* ---------- 回到顶部与页内导航高亮 ---------- */
    var toTop = document.createElement('button');
    toTop.className = 'ms-totop';
    toTop.type = 'button';
    toTop.setAttribute('aria-label', '回到顶部');
    toTop.textContent = '↑';
    document.body.appendChild(toTop);
    window.addEventListener('scroll', function () { toTop.classList.toggle('is-show', window.scrollY > 500); }, { passive: true });
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    var navLinks = Array.prototype.slice.call(document.querySelectorAll('#msSubnav a'));
    var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
            if (!e.isIntersecting) return;
            navLinks.forEach(function (a) { a.classList.toggle('is-cur', a.getAttribute('href') === '#' + e.target.id); });
        });
    }, { rootMargin: '-25% 0px -70% 0px' });
    ['groups', 'paths', 'library', 'notes', 'about'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) io.observe(el);
    });

    /* 嵌入模式：向宿主页面报告内容高度，供 iframe 自动撑高 */
    if (document.documentElement.classList.contains('embed')) {
        var report = function () {
            try { parent.postMessage({ type: 'mediastack:height', height: document.documentElement.scrollHeight }, '*'); } catch (e) {}
        };
        if (window.ResizeObserver) new ResizeObserver(report).observe(document.documentElement);
        window.addEventListener('load', report);
        window.addEventListener('resize', report);
    }
})();
