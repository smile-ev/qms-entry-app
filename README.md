# 恒通 QMS 录入端（qms-entry-app）

纯录入应用：无角色、无流程状态机。一人填完表头 + 全部检查项。

## 单据范围

| 类型 | 表号 | 数量 |
|------|------|------|
| 工序流程卡 | ZLHT/QR-8.6-40 | 23 张（D 阶段全量） |
| 结构件检验记录 | ZLHT/QR8.6-9 | 22 张 |
| 机加检测记录 | ZLHT/QP-7.4.3-01 | 1 张（车架中段焊接） |

模板来自附件 Excel/Word 抽取，保存在 `src/data/catalog-*.json`。

## 使用

```bash
cd qms-entry-app
npm install
npm run dev
```

- 手机端：http://localhost:5173/m  
- PC 端：http://localhost:5173/pc  

数据仅存本机 `localStorage`（`ht-qms-entry-v2`）。

## 能力对照

1. 录入全在手机端  
2. 列表尽量密、一屏多单  
3. 表头 / 检查项分页签分开  
4. 检查项一页列全，点开底部抽屉填写  
5. 无角色切换，自检+专检 / 实测+复验同页可填  
6. PC 可看全部单据、完成率统计、Excel/PDF 导出（含签名栏与合格章占位）

原演示流程端 `../qms-app` 保留不动。
