/* 技能库 (/skills/) 的渲染逻辑。
 * 数据来自页面里的一行 `window.SKILLS_DATA = {{ site.data.skills | jsonify }}`，
 * 这里不再出现任何字面量数据；分组定义随数据一起下发。 */
(function () {
    'use strict';
    var DATA = window.SKILLS_DATA;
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
    function tierBadge(x) { return '<span class="sk-badge ' + TIER[x.tier][1] + '">' + TIER[x.tier][0] + '</span>'; }
    /* 许可证只在约束较强时才上标签：传染性、禁商用、需授权、自定义条款 */
    function restrictive(lic) { return /^(AGPL|GPL|CC BY-NC|BSL|自定义)/.test(lic); }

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
    put('skHeroTotal', NP);
    put('skFactGroups', String(G.length));
    put('skFactPicks', String(nPick));
    put('skLive', NP + ' 个技能已收录');
    put('skGroupsNum', G.length + ' 个方向 · ' + NP + ' 个技能');
    put('skGroupsTitle', cnNum(G.length) + '个方向');
    put('skLibTotal', NP + ' 个技能');
    put('skFootTotal', NP);
    put('skFootGroups', String(G.length));

    /* ---------- Hero：方向分布 ---------- */
    var maxN = Math.max.apply(null, gStat.map(function (s) { return s.n; }));
    document.getElementById('skDist').innerHTML = G.map(function (g, i) {
        return '<button class="sk-dist" type="button" data-c="' + g.slug + '" title="查看「' + esc(g.name) + '」的 ' + gStat[i].n + ' 个技能">' +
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
    document.getElementById('skKpis').innerHTML = KPIS.map(function (k) {
        return '<div class="sk-kpi" style="--kc:' + k.c + '"><div class="l">' + k.l + '</div>' +
            '<div class="n">' + k.n + '</div><div class="d">' + k.d + '</div></div>';
    }).join('');

    /* ---------- 分组总览 ---------- */
    document.getElementById('skGroupGrid').innerHTML = G.map(function (g, i) {
        var s = gStat[i];
        var okW = s.n ? Math.round(s.ok / s.n * 100) : 0;
        var reps = s.picks.slice(0, 3).map(function (x) {
            return '<a href="' + gh(x.n) + '" target="_blank" rel="noopener">' + esc(x.n) + '</a>';
        }).join(' · ');
        return '<article class="sk-gcard">' +
            '<div class="sk-gcard-top"><span class="idx">' + pad2(i + 1) + '</span><h3>' + esc(g.name) + '</h3><span class="cnt">' + s.n + ' 个</span></div>' +
            '<span class="sk-gcard-en">' + esc(g.en) + '</span>' +
            '<p class="sk-gcard-lead">' + esc(g.lead) + '</p>' +
            '<div class="sk-meter" aria-hidden="true"><i class="ok" style="width:' + okW + '%"></i><i class="key" style="width:' + (100 - okW) + '%"></i></div>' +
            '<p class="sk-meter-note">开箱即用 ' + s.ok + ' · 需 key 或依赖 ' + (s.n - s.ok) + ' · 首选 ' + s.picks.length + '</p>' +
            '<p class="sk-gcard-reps"><b>首选</b>　' + reps + '</p>' +
            '<button class="sk-gbtn" type="button" data-c="' + g.slug + '"><span>查看本组 ' + s.n + ' 个</span><span aria-hidden="true">→</span></button>' +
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
          n: '抓热点和推草稿箱依赖平台接口，有时效与风控风险，先用备用号试。' },
        { t: '剪视频、做动效', d: '口播切片、字幕配音、解说成片、动效短片。', picks: [
            ['louisedesadeleer/clipify', '长视频切短片：找高光、9:16 重构图、烧字幕，全本地无需 key。'],
            ['Agentchengfeng/chengfeng-videocut-skills', '中文口播剪辑：切口播、识别口误、成片合成。'],
            ['iart-ai/motion-skills', '动态字体、数据动画、讲解视频、竖屏短片，19 个可安装 pack。'],
            ['OpenMontageInc/OpenMontage', '调研、写稿、素材、剪辑、合成的全流程系统，零 key 可起步。']],
          n: '这一组几乎人人都要 ffmpeg。要导出剪映草稿，看 video-recap-skills（需 MiMo key）。' },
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
    document.getElementById('skPathTabs').innerHTML = PATHS.map(function (p, i) {
        return '<button class="sk-ptab' + (i === 0 ? ' is-on' : '') + '" type="button" role="tab" aria-selected="' + (i === 0) + '" data-i="' + i + '">' +
            '<span>' + esc(p.t) + '</span><span class="pn">' + pad2(i + 1) + '</span></button>';
    }).join('');
    put('skPathsNum', PATHS.length + ' 条路线');

    function renderPath(i) {
        curPath = i;
        var p = PATHS[i];
        document.querySelectorAll('.sk-ptab').forEach(function (b) {
            var on = +b.dataset.i === i;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        var h = '<h3 class="sk-pb-title">' + esc(p.t) + '</h3><p class="sk-pb-desc">' + esc(p.d) + '</p><div class="sk-pb-label">RECOMMENDED</div>';
        p.picks.forEach(function (pk, j) {
            var x = byName(pk[0]);
            h += '<div class="sk-pick"><div class="n">' + pad2(j + 1) + '</div><div class="b">' +
                '<a href="' + gh(pk[0]) + '" target="_blank" rel="noopener">' + esc(pk[0]) + '</a>' + (x ? tierBadge(x) : '') +
                '<p>' + esc(pk[1]) + '</p></div></div>';
        });
        h += '<div class="sk-pb-note"><b>提醒</b>　' + esc(p.n) + '</div>';
        document.getElementById('skPathBody').innerHTML = h;
    }
    document.getElementById('skPathTabs').addEventListener('click', function (e) {
        var b = e.target.closest('.sk-ptab');
        if (b) renderPath(+b.dataset.i);
    });
    renderPath(0);

    /* ---------- 技能库：筛选 / 搜索 / 排序 / 分组渲染 ---------- */
    var F = { cat: 'all', tier: 'all', pick: false, zh: false, sort: 'group', view: 'grid' };
    var grid = document.getElementById('skGrid');
    var qEl = document.getElementById('skQ');

    function chips(el, html) {
        el.innerHTML = html;
    }
    function renderChips() {
        chips(document.getElementById('skFCat'),
            '<button class="sk-chip' + (F.cat === 'all' ? ' is-on' : '') + '" type="button" data-f="cat" data-v="all">全部<b>' + D.length + '</b></button>' +
            G.map(function (g, i) {
                return '<button class="sk-chip' + (F.cat === g.slug ? ' is-on' : '') + '" type="button" data-f="cat" data-v="' + g.slug + '">' +
                    pad2(i + 1) + ' ' + esc(g.name) + '<b>' + gStat[i].n + '</b></button>';
            }).join(''));
        chips(document.getElementById('skFTier'),
            '<button class="sk-chip' + (F.tier === 'all' ? ' is-on' : '') + '" type="button" data-f="tier" data-v="all">成本不限</button>' +
            '<button class="sk-chip' + (F.tier === 'green' ? ' is-on' : '') + '" type="button" data-f="tier" data-v="green">开箱即用<b>' + nGreen + '</b></button>' +
            '<button class="sk-chip' + (F.tier === 'amber' ? ' is-on' : '') + '" type="button" data-f="tier" data-v="amber">需 key 或依赖<b>' + (D.length - nGreen) + '</b></button>');
        chips(document.getElementById('skFToggle'),
            '<button class="sk-chip' + (F.pick ? ' is-on' : '') + '" type="button" data-f="pick" aria-pressed="' + F.pick + '">只看首选<b>' + nPick + '</b></button>' +
            '<button class="sk-chip' + (F.zh ? ' is-on' : '') + '" type="button" data-f="zh" aria-pressed="' + F.zh + '">中文原生<b>' + nZh + '</b></button>');
    }
    document.querySelector('.sk-toolbar').addEventListener('click', function (e) {
        var b = e.target.closest('.sk-chip');
        if (!b) return;
        var f = b.dataset.f, v = b.dataset.v;
        if (f === 'pick' || f === 'zh') F[f] = !F[f]; else F[f] = v;
        renderChips();
        renderLib();
    });

    function card(x, flat, compact) {
        var name = '<div class="sk-card-name"><a href="' + gh(x.n) + '" target="_blank" rel="noopener">' + esc(x.n) + '</a><span class="ext" aria-hidden="true">↗</span></div>';
        var star = '<div class="sk-card-star"><i>★</i>' + esc(x.sl) + '<small>更新 ' + esc(x.u) + '</small></div>';
        var desc = '<div class="sk-card-desc">' + esc(x.d) + '</div>';
        var note = x.note ? '<div class="sk-card-note">' + esc(x.note) + '</div>' : '';
        var tags = '<div class="sk-card-tags">' +
            (x.pick ? '<span class="sk-badge is-pick">首选</span>' : '') + tierBadge(x) +
            (flat ? '<span class="sk-badge">' + esc(G[GI[x.c]].name) + '</span>' : '') +
            '<span class="sk-badge">' + TYPE[x.t] + '</span>' +
            (x.off ? '<span class="sk-badge">官方</span>' : '') +
            (x.zh ? '<span class="sk-badge">中文</span>' : '') +
            (restrictive(x.lic) ? '<span class="sk-badge">' + esc(x.lic) + '</span>' : '') +
            '</div>';
        var inst = x.i ? '<div class="sk-card-inst">安装 <code>' + esc(x.i) + '</code></div>' : '';
        if (compact) {
            return '<div class="sk-card"><div class="main">' + name + desc + note + tags + inst + '</div><div class="side">' + star + '</div></div>';
        }
        return '<div class="sk-card"><div class="sk-card-top">' + name + star + '</div>' + desc + note + tags + inst + '</div>';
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
        document.getElementById('skCount').textContent = list.length + ' / ' + D.length + ' 个技能' + (parts.length ? ' · ' + parts.join(' · ') : '');

        var compact = F.view === 'compact';
        grid.className = 'sk-grid' + (compact ? ' is-compact' : '');
        if (!list.length) {
            grid.innerHTML = '<div class="sk-empty">没有匹配的技能，换个筛选条件试试</div>';
            return;
        }
        var html = '';
        if (flat) {
            html = list.map(function (x) { return card(x, true, compact); }).join('');
        } else {
            G.forEach(function (g, i) {
                var sub = list.filter(function (x) { return x.c === g.slug; });
                if (!sub.length) return;
                html += '<div class="sk-ghead" id="sk-g-' + g.slug + '"><span class="idx">' + pad2(i + 1) + '</span>' +
                    '<h3>' + esc(g.name) + '</h3><span class="cnt">' + sub.length + ' 个</span>' +
                    '<p class="lead">' + esc(g.lead) + '</p></div>' +
                    sub.map(function (x) { return card(x, false, compact); }).join('');
            });
        }
        grid.innerHTML = html;
    }
    qEl.addEventListener('input', renderLib);
    document.getElementById('skSort').addEventListener('change', function (e) { F.sort = e.target.value; renderLib(); });
    document.getElementById('skView').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        F.view = b.dataset.v;
        document.querySelectorAll('#skView button').forEach(function (o) { o.classList.toggle('is-on', o === b); });
        renderLib();
    });

    /* 从分组卡、方向分布跳进技能库：应用该方向并滚到对应的分组标题 */
    function jumpTo(slug) {
        F.cat = slug;
        F.sort = 'group';
        document.getElementById('skSort').value = 'group';
        qEl.value = '';
        renderChips();
        renderLib();
        var target = document.getElementById('sk-g-' + slug);
        if (target) {
            var y = target.getBoundingClientRect().top + window.scrollY - 150;
            window.scrollTo({ top: y, behavior: 'smooth' });
        } else {
            document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
        }
    }
    [document.getElementById('skGroupGrid'), document.getElementById('skDist')].forEach(function (el) {
        el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-c]');
            if (b) jumpTo(b.dataset.c);
        });
    });
    renderChips();
    renderLib();

    /* ---------- 回到顶部与页内导航高亮 ---------- */
    var toTop = document.createElement('button');
    toTop.className = 'sk-totop';
    toTop.type = 'button';
    toTop.setAttribute('aria-label', '回到顶部');
    toTop.textContent = '↑';
    document.body.appendChild(toTop);
    window.addEventListener('scroll', function () { toTop.classList.toggle('is-show', window.scrollY > 500); }, { passive: true });
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    var navLinks = Array.prototype.slice.call(document.querySelectorAll('#skSubnav a'));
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

    /* 嵌入模式：向宿主页面报告内容高度，供 iframe 自动撑高。
       消息类型沿用改名前的 mediastack:height，外站宿主的监听不受改名影响 */
    if (document.documentElement.classList.contains('embed')) {
        var report = function () {
            try { parent.postMessage({ type: 'mediastack:height', height: document.documentElement.scrollHeight }, '*'); } catch (e) {}
        };
        if (window.ResizeObserver) new ResizeObserver(report).observe(document.documentElement);
        window.addEventListener('load', report);
        window.addEventListener('resize', report);
    }
})();
