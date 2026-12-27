/**
 * 中国空间站历史演进与未来规划时间轴控制器（1992–2035，共 12 个关键演化节点）
 * --------------------------------------------------------------------------
 * 职责边界（严格与爆炸视图解耦）：
 * - 仅管理“当前时间节点哪些部件可见”以及“各部件的基准对接位姿 (basePosition / baseRotation)”。
 * - 完整演绎主线：
 *   921蓝图 → 神舟飞船 → 天宫一号 → 天宫二号 → 天和核心舱 → 核心+双船 →
 *   “一”字构型 → “L”构型 → “T”字基本构型(2022–2025) →
 *   梦舟/轻舟+巡天共轨(2026–2027) → “十”字四舱扩容(2028–2030) → “干”字六舱母港(2030–2035)
 */
import * as THREE from 'three';

export const TIMELINE_MILESTONES = [
  {
    id: 'era_blueprint',
    sliderStart: 0,
    sliderAnchor: 42,
    sliderEnd: 83,
    yearRange: '1992–1999',
    dateLabel: '1992.09 – 1999.10',
    title: '立项与战略蓝图',
    shortLabel: '921立项',
    configType: '规划蓝图',
    summary: '1992 年 9 月 21 日中国载人航天工程（“921工程”）正式立项，确立“三步走”发展战略，擘画近地轨道长期驻留空间站蓝图。',
    massTons: '规划阶段',
    wingspan: '规划 ~55 m',
    isFuture: false,
  },
  {
    id: 'era_shenzhou',
    sliderStart: 83,
    sliderAnchor: 125,
    sliderEnd: 166,
    yearRange: '1999–2011',
    dateLabel: '1999.11 – 2011.08',
    title: '神舟飞船阶段',
    shortLabel: '神舟飞船',
    configType: '第一步 · 独立载人飞船',
    summary: '从神舟一号无人首飞到神舟五号杨利伟首飞太空、神舟七号空间出舱，中国全面掌握天地往返技术。',
    massTons: '~7.8 吨',
    wingspan: '10.4 m',
    isFuture: false,
  },
  {
    id: 'era_tg1',
    sliderStart: 166,
    sliderAnchor: 208,
    sliderEnd: 250,
    yearRange: '2011–2016',
    dateLabel: '2011.09 – 2016.08',
    title: '天宫一号阶段',
    shortLabel: '天宫一号',
    configType: '第二步 · 目标飞行器对接',
    summary: '天宫一号目标飞行器入轨，先后与神舟八号、九号、十号实现自动与手动空间交会对接，突破在轨驻留关键技术。',
    massTons: '~16.6 吨（组合体）',
    wingspan: '18.4 m',
    isFuture: false,
  },
  {
    id: 'era_tg2',
    sliderStart: 250,
    sliderAnchor: 292,
    sliderEnd: 333,
    yearRange: '2016–2021',
    dateLabel: '2016.09 – 2021.03',
    title: '天宫二号阶段',
    shortLabel: '天宫二号',
    configType: '第二步 · 空间实验室',
    summary: '天宫二号空间实验室与神舟十一号对接，景海鹏、陈冬驻留 33 天，并与天舟一号完成我国首次在轨推进剂补加。',
    massTons: '~16.8 吨（组合体）',
    wingspan: '18.4 m',
    isFuture: false,
  },
  {
    id: 'era_tianhe',
    sliderStart: 333,
    sliderAnchor: 375,
    sliderEnd: 416,
    yearRange: '2021.4–6',
    dateLabel: '2021.04 – 2021.06',
    title: '天和核心舱入轨',
    shortLabel: '天和核心舱',
    configType: '第三步 · 空间站首舱',
    summary: '2021 年 4 月 29 日，长征五号 B 遥二运载火箭成功将天和核心舱送入预定轨道，中国空间站在轨建造大幕正式拉开。',
    massTons: '~22.5 吨',
    wingspan: '25.4 m',
    isFuture: false,
  },
  {
    id: 'era_key',
    sliderStart: 416,
    sliderAnchor: 458,
    sliderEnd: 500,
    yearRange: '2021.6–22.6',
    dateLabel: '2021.06 – 2022.06',
    title: '核心舱 + 货运/载人',
    shortLabel: '核心+双船',
    configType: '关键技术验证阶段',
    summary: '天舟二号货运飞船与神舟十二号载人飞船相继对接天和核心舱，聂海胜、刘伯明、汤洪波成为首批进驻中国空间站的航天员。',
    massTons: '~38.5 吨',
    wingspan: '25.4 m',
    isFuture: false,
  },
  {
    id: 'era_i_shape',
    sliderStart: 500,
    sliderAnchor: 542,
    sliderEnd: 583,
    yearRange: '2022.7–10',
    dateLabel: '2022.07 – 2022.10',
    title: '“一”字构型',
    shortLabel: '“一”字',
    configType: '问天轴向对接',
    summary: '2022 年 7 月 24 日问天实验舱发射并轴向停靠于天和前向端口，形成“天舟-天和-问天”一字构型，神舟十四号停靠径向端口。',
    massTons: '~64 吨',
    wingspan: '55.0 m',
    isFuture: false,
  },
  {
    id: 'era_l_shape',
    sliderStart: 583,
    sliderAnchor: 625,
    sliderEnd: 666,
    yearRange: '2022.10–11',
    dateLabel: '2022.10 – 2022.11',
    title: '“L”构型',
    shortLabel: '“L”字',
    configType: '问天转位 · 梦天前向对接',
    summary: '问天实验舱在轨平面转位 90° 至左舷侧向停泊口；10 月 31 日梦天实验舱对接前向端口，构成标志性的“L”字构型。',
    massTons: '~78 吨',
    wingspan: '55.0 m',
    isFuture: false,
  },
  {
    id: 'era_t_shape',
    sliderStart: 666,
    sliderAnchor: 708,
    sliderEnd: 750,
    yearRange: '2022.11–25',
    dateLabel: '2022.11 – 2025',
    title: '“T”字基本构型',
    shortLabel: '“T”字建成',
    configType: '三舱三船 · 当前建成基本构型',
    summary: '2022 年 11 月 3 日梦天实验舱转位到位，“T”字三舱基本构型在轨建成；神舟前向/径向与天舟后向三船并泊，进入十年以上应用与发展期。',
    massTons: '~95–100 吨（三舱三船）',
    wingspan: '55.0 m（双实验舱）',
    isFuture: false,
  },
  {
    id: 'era_nextgen_2027',
    sliderStart: 750,
    sliderAnchor: 792,
    sliderEnd: 833,
    yearRange: '2026–2027',
    dateLabel: '2026 – 2027 · 规划',
    title: '梦舟/轻舟 + 巡天共轨',
    shortLabel: '梦舟·巡天',
    configType: '新一代天地往返 · 巡天共轨伴飞',
    summary: '新一代可重复使用“梦舟”载人飞船与低成本“轻舟”货运飞船投入运营；2 米口径巡天空间望远镜（CSST）入轨并与天宫共轨伴飞。',
    massTons: '~115 吨（含伴飞巡天）',
    wingspan: '55.0 m + 巡天 22 m',
    isFuture: true,
  },
  {
    id: 'era_cross_2030',
    sliderStart: 833,
    sliderAnchor: 875,
    sliderEnd: 916,
    yearRange: '2028–2030',
    dateLabel: '2028 – 2030 · 扩容',
    title: '“十”字构型（四舱扩容）',
    shortLabel: '“十”字四舱',
    configType: '二次扩容 · 扩展核心舱对接',
    summary: '在天和前向对接口增建“扩展核心舱/多功能节点舱”，空间站由“T”字升级为“十”字四舱构型；巡天望远镜主动停靠前向口接受在轨维护。',
    massTons: '~135 吨（四舱多船）',
    wingspan: '55.0 m + 38 m 高位翼',
    isFuture: true,
  },
  {
    id: 'era_gan_2035',
    sliderStart: 916,
    sliderAnchor: 960,
    sliderEnd: 1000,
    yearRange: '2030–2035',
    dateLabel: '2030 – 2035 · 远期规划',
    title: '“干”字构型（2035 六舱母港）',
    shortLabel: '2035“干”字',
    configType: '远景规划 · 六舱 180 吨级太空母港',
    summary: '在扩展节点舱两侧对称扩展两座大型实验舱，形成六舱双横梁“干”字构型；总重达 180 吨级，支持多船停靠、在轨制造与巡天望远镜长期母港保障。',
    massTons: '~180 吨级（六舱母港）',
    wingspan: '三对大型柔性翼矩阵',
    isFuture: true,
  },
];

const HALF_PI = Math.PI / 2;

/** 各对接口的精确基准位姿（单位：米） */
export const DOCKING_POSES = {
  ORIGIN: { pos: [0, 0, 0], rot: [0, 0, 0] },
  TG_FORWARD: { pos: [0, 0, 5.2], rot: [0, 0, 0] },
  TIANHE_FORWARD: { pos: [0, 0, 7.25], rot: [0, 0, 0] },
  TIANHE_NADIR: { pos: [0, -1.45, 5.8], rot: [HALF_PI, 0, 0] },
  TIANHE_AFT: { pos: [0, 0, -8.3], rot: [0, 0, 0] },

  // 问天实验舱
  WENTIAN_AXIAL: { pos: [0, 0, 7.25], rot: [0, -HALF_PI, 0], explode: [0, 0, 16.5] },
  WENTIAN_LATERAL: { pos: [1.45, 0, 5.8], rot: [0, 0, 0], explode: [16, 0, 0] },
  // 梦天实验舱
  MENGTIAN_AXIAL: { pos: [0, 0, 7.25], rot: [0, HALF_PI, 0], explode: [0, 0, 16.5] },
  MENGTIAN_LATERAL: { pos: [-1.45, 0, 5.8], rot: [0, 0, 0], explode: [-16, 0, 0] },

  // 扩展核心舱（对接天和前向 +Z，节点舱位于世界 z = +21.05，前向维护口 z = +22.50）
  CORE_EXT_DOCKED: { pos: [0, 0, 7.25], rot: [0, 0, 0] },
  EXT_NODE_FORWARD: { pos: [0, 0, 22.5], rot: [0, 0, 0] },
  EXP_LAB_PORT: { pos: [1.45, 0, 21.05], rot: [0, 0, 0], explode: [17, 0, 0] },
  EXP_LAB_STBD: { pos: [-1.45, 0, 21.05], rot: [0, 0, 0], explode: [-17, 0, 0] },

  // 巡天空间望远镜：共轨伴飞（空间站后上方开阔深空处，完整展示 2m 镀金主镜与遮光罩）vs 主动停靠维护
  XUNTIAN_COORBIT: { pos: [4.5, 18.5, 5.0], rot: [-0.15, 0.72, -0.05], explode: [4, 12, 8] },
  XUNTIAN_DOCKED: { pos: [0, 0, 22.5], rot: [0, 0, 0], explode: [0, 8, 22] },
};

export class TimelineController {
  constructor(parts) {
    this.parts = parts;
    this.sliderValue = 960; // 默认展示 2030–2035 “干”字六舱太空母港，直观呈现细化模型与未来扩展构型
    this.currentMilestone = this.getMilestoneForValue(this.sliderValue);

    this.animState = {};
    for (const id of Object.keys(parts)) {
      this.animState[id] = { grow: 0 };
    }

    this.applyTargetState(true);
  }

  getMilestoneForValue(val) {
    for (const m of TIMELINE_MILESTONES) {
      if (val <= m.sliderEnd) return m;
    }
    return TIMELINE_MILESTONES[TIMELINE_MILESTONES.length - 1];
  }

  setSliderValue(val) {
    this.sliderValue = THREE.MathUtils.clamp(val, 0, 1000);
    this.applyTargetState(false);
    return this.currentMilestone;
  }

  jumpToMilestone(milestoneId) {
    const found = TIMELINE_MILESTONES.find((m) => m.id === milestoneId);
    if (!found) return null;
    this.sliderValue = found.sliderAnchor;
    this.applyTargetState(false);
    return found;
  }

  getConfigurationForValue(val) {
    const m = this.getMilestoneForValue(val);
    const cfg = {
      milestone: m,
      parts: {
        blueprintGhost: { visible: false, pose: DOCKING_POSES.ORIGIN },
        shenzhouSolo: { visible: false, pose: DOCKING_POSES.ORIGIN },
        tiangong1: { visible: false, pose: DOCKING_POSES.ORIGIN },
        tiangong2: { visible: false, pose: DOCKING_POSES.ORIGIN },
        tianhe: { visible: false, pose: DOCKING_POSES.ORIGIN },
        wentian: { visible: false, pose: DOCKING_POSES.WENTIAN_LATERAL, explode: DOCKING_POSES.WENTIAN_LATERAL.explode },
        mengtian: { visible: false, pose: DOCKING_POSES.MENGTIAN_LATERAL, explode: DOCKING_POSES.MENGTIAN_LATERAL.explode },
        shenzhouForward: { visible: false, pose: DOCKING_POSES.TIANHE_FORWARD, labelOverride: null, dateOverride: null },
        shenzhouNadir: { visible: false, pose: DOCKING_POSES.TIANHE_NADIR, labelOverride: null, dateOverride: null },
        tianzhou: { visible: false, pose: DOCKING_POSES.TIANHE_AFT, labelOverride: null, dateOverride: null },
        mengzhou: { visible: false, pose: DOCKING_POSES.TIANHE_FORWARD },
        qingzhou: { visible: false, pose: DOCKING_POSES.TIANHE_AFT },
        xuntian: { visible: false, pose: DOCKING_POSES.XUNTIAN_COORBIT, explode: DOCKING_POSES.XUNTIAN_COORBIT.explode },
        coreExtension: { visible: false, pose: DOCKING_POSES.CORE_EXT_DOCKED },
        expLabPort: { visible: false, pose: DOCKING_POSES.EXP_LAB_PORT, explode: DOCKING_POSES.EXP_LAB_PORT.explode },
        expLabStbd: { visible: false, pose: DOCKING_POSES.EXP_LAB_STBD, explode: DOCKING_POSES.EXP_LAB_STBD.explode },
      },
    };

    switch (m.id) {
      case 'era_blueprint':
        cfg.parts.blueprintGhost.visible = true;
        break;

      case 'era_shenzhou':
        cfg.parts.shenzhouSolo.visible = true;
        cfg.parts.shenzhouSolo.pose = DOCKING_POSES.ORIGIN;
        break;

      case 'era_tg1':
        cfg.parts.tiangong1.visible = true;
        cfg.parts.shenzhouForward.visible = true;
        cfg.parts.shenzhouForward.pose = DOCKING_POSES.TG_FORWARD;
        cfg.parts.shenzhouForward.labelOverride = '神舟九号 / 十号载人飞船';
        cfg.parts.shenzhouForward.dateOverride = '2012.6.16 (手动交会对接)';
        break;

      case 'era_tg2':
        cfg.parts.tiangong2.visible = true;
        cfg.parts.shenzhouForward.visible = true;
        cfg.parts.shenzhouForward.pose = DOCKING_POSES.TG_FORWARD;
        cfg.parts.shenzhouForward.labelOverride = '神舟十一号载人飞船';
        cfg.parts.shenzhouForward.dateOverride = '2016.10.17 (33天中期驻留)';
        break;

      case 'era_tianhe':
        cfg.parts.tianhe.visible = true;
        break;

      case 'era_key':
        cfg.parts.tianhe.visible = true;
        cfg.parts.tianzhou.visible = true;
        cfg.parts.tianzhou.labelOverride = '天舟二号货运飞船';
        cfg.parts.tianzhou.dateOverride = '2021.5.29 (首次推进剂补加)';
        cfg.parts.shenzhouForward.visible = true;
        cfg.parts.shenzhouForward.pose = DOCKING_POSES.TIANHE_FORWARD;
        cfg.parts.shenzhouForward.labelOverride = '神舟十二号载人飞船';
        cfg.parts.shenzhouForward.dateOverride = '2021.6.17 (首批航天员进驻)';
        break;

      case 'era_i_shape':
        cfg.parts.tianhe.visible = true;
        cfg.parts.wentian.visible = true;
        cfg.parts.wentian.pose = DOCKING_POSES.WENTIAN_AXIAL;
        cfg.parts.wentian.explode = DOCKING_POSES.WENTIAN_AXIAL.explode;
        cfg.parts.shenzhouNadir.visible = true;
        cfg.parts.shenzhouNadir.labelOverride = '神舟十四号载人飞船（径向）';
        cfg.parts.shenzhouNadir.dateOverride = '2022.6.5 (问天任务乘组)';
        cfg.parts.tianzhou.visible = true;
        cfg.parts.tianzhou.labelOverride = '天舟四号货运飞船';
        cfg.parts.tianzhou.dateOverride = '2022.5.10';
        break;

      case 'era_l_shape':
        cfg.parts.tianhe.visible = true;
        cfg.parts.wentian.visible = true;
        cfg.parts.wentian.pose = DOCKING_POSES.WENTIAN_LATERAL;
        cfg.parts.wentian.explode = DOCKING_POSES.WENTIAN_LATERAL.explode;
        cfg.parts.mengtian.visible = true;
        cfg.parts.mengtian.pose = DOCKING_POSES.MENGTIAN_AXIAL;
        cfg.parts.mengtian.explode = DOCKING_POSES.MENGTIAN_AXIAL.explode;
        cfg.parts.shenzhouNadir.visible = true;
        cfg.parts.shenzhouNadir.labelOverride = '神舟十四号载人飞船（径向）';
        cfg.parts.shenzhouNadir.dateOverride = '2022.6.5';
        cfg.parts.tianzhou.visible = true;
        cfg.parts.tianzhou.labelOverride = '天舟五号货运飞船';
        cfg.parts.tianzhou.dateOverride = '2022.11.12 (2小时快速交会)';
        break;

      case 'era_t_shape':
        cfg.parts.tianhe.visible = true;
        cfg.parts.wentian.visible = true;
        cfg.parts.wentian.pose = DOCKING_POSES.WENTIAN_LATERAL;
        cfg.parts.wentian.explode = DOCKING_POSES.WENTIAN_LATERAL.explode;
        cfg.parts.mengtian.visible = true;
        cfg.parts.mengtian.pose = DOCKING_POSES.MENGTIAN_LATERAL;
        cfg.parts.mengtian.explode = DOCKING_POSES.MENGTIAN_LATERAL.explode;
        cfg.parts.shenzhouForward.visible = true;
        cfg.parts.shenzhouForward.pose = DOCKING_POSES.TIANHE_FORWARD;
        cfg.parts.shenzhouForward.labelOverride = '神舟十五号载人飞船（前向）';
        cfg.parts.shenzhouForward.dateOverride = '2022.11.29 (首次在轨乘组轮换)';
        cfg.parts.shenzhouNadir.visible = true;
        cfg.parts.shenzhouNadir.labelOverride = '神舟十四号载人飞船（径向）';
        cfg.parts.shenzhouNadir.dateOverride = '2022.6.5 (三舱三船最大构型)';
        cfg.parts.tianzhou.visible = true;
        cfg.parts.tianzhou.labelOverride = '天舟五号货运飞船（后向）';
        cfg.parts.tianzhou.dateOverride = '2022.11.12';
        break;

      case 'era_nextgen_2027':
        cfg.parts.tianhe.visible = true;
        cfg.parts.wentian.visible = true;
        cfg.parts.wentian.pose = DOCKING_POSES.WENTIAN_LATERAL;
        cfg.parts.wentian.explode = DOCKING_POSES.WENTIAN_LATERAL.explode;
        cfg.parts.mengtian.visible = true;
        cfg.parts.mengtian.pose = DOCKING_POSES.MENGTIAN_LATERAL;
        cfg.parts.mengtian.explode = DOCKING_POSES.MENGTIAN_LATERAL.explode;
        cfg.parts.mengzhou.visible = true;
        cfg.parts.mengzhou.pose = DOCKING_POSES.TIANHE_FORWARD;
        cfg.parts.mengzhou.labelOverride = '梦舟载人飞船（前向首访）';
        cfg.parts.mengzhou.dateOverride = '规划 2026–2027';
        cfg.parts.shenzhouNadir.visible = true;
        cfg.parts.shenzhouNadir.labelOverride = '神舟载人飞船（径向轮换）';
        cfg.parts.shenzhouNadir.dateOverride = '2026–2027';
        cfg.parts.qingzhou.visible = true;
        cfg.parts.qingzhou.pose = DOCKING_POSES.TIANHE_AFT;
        cfg.parts.xuntian.visible = true;
        cfg.parts.xuntian.pose = DOCKING_POSES.XUNTIAN_COORBIT;
        cfg.parts.xuntian.explode = DOCKING_POSES.XUNTIAN_COORBIT.explode;
        break;

      case 'era_cross_2030':
        cfg.parts.tianhe.visible = true;
        cfg.parts.wentian.visible = true;
        cfg.parts.wentian.pose = DOCKING_POSES.WENTIAN_LATERAL;
        cfg.parts.wentian.explode = DOCKING_POSES.WENTIAN_LATERAL.explode;
        cfg.parts.mengtian.visible = true;
        cfg.parts.mengtian.pose = DOCKING_POSES.MENGTIAN_LATERAL;
        cfg.parts.mengtian.explode = DOCKING_POSES.MENGTIAN_LATERAL.explode;
        cfg.parts.coreExtension.visible = true;
        cfg.parts.coreExtension.pose = DOCKING_POSES.CORE_EXT_DOCKED;
        // 巡天空间望远镜主动停靠扩展节点前向维护口！
        cfg.parts.xuntian.visible = true;
        cfg.parts.xuntian.pose = DOCKING_POSES.XUNTIAN_DOCKED;
        cfg.parts.xuntian.explode = DOCKING_POSES.XUNTIAN_DOCKED.explode;
        cfg.parts.xuntian.labelOverride = '巡天空间望远镜（停靠在轨维护）';
        cfg.parts.xuntian.dateOverride = '规划 2028–2030';
        // 梦舟载人飞船停靠天和径向端口
        cfg.parts.mengzhou.visible = true;
        cfg.parts.mengzhou.pose = DOCKING_POSES.TIANHE_NADIR;
        cfg.parts.mengzhou.labelOverride = '梦舟载人飞船（径向停靠）';
        cfg.parts.mengzhou.dateOverride = '规划 2028–2030';
        cfg.parts.qingzhou.visible = true;
        cfg.parts.qingzhou.pose = DOCKING_POSES.TIANHE_AFT;
        break;

      case 'era_gan_2035':
      default:
        cfg.parts.tianhe.visible = true;
        cfg.parts.wentian.visible = true;
        cfg.parts.wentian.pose = DOCKING_POSES.WENTIAN_LATERAL;
        cfg.parts.wentian.explode = DOCKING_POSES.WENTIAN_LATERAL.explode;
        cfg.parts.mengtian.visible = true;
        cfg.parts.mengtian.pose = DOCKING_POSES.MENGTIAN_LATERAL;
        cfg.parts.mengtian.explode = DOCKING_POSES.MENGTIAN_LATERAL.explode;
        cfg.parts.coreExtension.visible = true;
        cfg.parts.coreExtension.pose = DOCKING_POSES.CORE_EXT_DOCKED;
        cfg.parts.expLabPort.visible = true;
        cfg.parts.expLabPort.pose = DOCKING_POSES.EXP_LAB_PORT;
        cfg.parts.expLabPort.explode = DOCKING_POSES.EXP_LAB_PORT.explode;
        cfg.parts.expLabStbd.visible = true;
        cfg.parts.expLabStbd.pose = DOCKING_POSES.EXP_LAB_STBD;
        cfg.parts.expLabStbd.explode = DOCKING_POSES.EXP_LAB_STBD.explode;
        cfg.parts.mengzhou.visible = true;
        cfg.parts.mengzhou.pose = DOCKING_POSES.EXT_NODE_FORWARD;
        cfg.parts.mengzhou.labelOverride = '梦舟载人飞船（扩展节点前向）';
        cfg.parts.mengzhou.dateOverride = '规划 2030–2035';
        cfg.parts.shenzhouNadir.visible = true;
        cfg.parts.shenzhouNadir.labelOverride = '神舟载人飞船（径向端口）';
        cfg.parts.shenzhouNadir.dateOverride = '多乘组轮换停靠';
        cfg.parts.qingzhou.visible = true;
        cfg.parts.qingzhou.pose = DOCKING_POSES.TIANHE_AFT;
        cfg.parts.xuntian.visible = true;
        cfg.parts.xuntian.pose = DOCKING_POSES.XUNTIAN_COORBIT;
        cfg.parts.xuntian.explode = DOCKING_POSES.XUNTIAN_COORBIT.explode;
        break;
    }

    return cfg;
  }

  applyTargetState(immediate = false) {
    const cfg = this.getConfigurationForValue(this.sliderValue);
    this.currentMilestone = cfg.milestone;

    for (const [id, target] of Object.entries(cfg.parts)) {
      const part = this.parts[id];
      if (!part) continue;

      const ud = part.userData;
      ud.targetVisible = target.visible;

      if (target.pose) {
        ud.targetBasePosition.set(...target.pose.pos);
        ud.targetBaseRotation.set(...target.pose.rot);
      }

      if (target.explode) {
        ud.explodeOffset = target.explode;
        ud.explodeOffsetVec.set(...target.explode);
      }

      if (target.labelOverride) ud.name = target.labelOverride;
      if (target.dateOverride) ud.launchDate = target.dateOverride;

      if (immediate) {
        ud.basePosition.copy(ud.targetBasePosition);
        ud.baseRotation.copy(ud.targetBaseRotation);
        this.animState[id].grow = target.visible ? 1 : 0;
        part.visible = target.visible;
      }
    }

    return cfg;
  }

  update(dt) {
    const cfg = this.getConfigurationForValue(this.sliderValue);
    const lerpAlpha = 1 - Math.exp(-dt * 6.5);

    for (const [id, target] of Object.entries(cfg.parts)) {
      const part = this.parts[id];
      const state = this.animState[id];
      if (!part || !state) continue;

      const ud = part.userData;
      const wantVisible = target.visible;

      const targetGrow = wantVisible ? 1 : 0;
      const speed = wantVisible ? 4.8 : 7.5;
      state.grow += (targetGrow - state.grow) * (1 - Math.exp(-dt * speed));

      if (Math.abs(state.grow - targetGrow) < 0.005) {
        state.grow = targetGrow;
      }

      if (state.grow <= 0.005) {
        part.visible = false;
        ud.basePosition.copy(ud.targetBasePosition);
        ud.baseRotation.copy(ud.targetBaseRotation);
        continue;
      }

      part.visible = true;

      const easedGrow = 1 - Math.pow(1 - Math.min(state.grow, 1), 3);
      part.scale.setScalar(Math.max(0.01, easedGrow));

      ud.basePosition.lerp(ud.targetBasePosition, lerpAlpha);
      ud.baseRotation.x = THREE.MathUtils.lerp(ud.baseRotation.x, ud.targetBaseRotation.x, lerpAlpha);
      ud.baseRotation.y = THREE.MathUtils.lerp(ud.baseRotation.y, ud.targetBaseRotation.y, lerpAlpha);
      ud.baseRotation.z = THREE.MathUtils.lerp(ud.baseRotation.z, ud.targetBaseRotation.z, lerpAlpha);
    }
  }

  getActiveParts() {
    return Object.values(this.parts).filter((p) => p.visible && p.scale.x > 0.15);
  }
}
