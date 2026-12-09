/** 当前阶段仅开放车架相关流程卡 / 结构件单据，其余暂隐藏 */
export function isActivePartDoc(partName: string): boolean {
  return (partName || "").includes("车架");
}
