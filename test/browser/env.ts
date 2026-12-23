/**
 * 浏览器测试读取的构建环境变量，用于控制 OnlyOffice 真实文档服务的集成用例。
 *
 * 变量来源：`.env`（默认 `VITE_ENABLE_ONLY_OFFICE_SERVER='false'`）与本地
 * `.env.local`（`VITE_ENABLE_ONLY_OFFICE_SERVER`、`VITE_ONLY_OFFICE_SERVER_URL`）。
 * 无头 CI 通常不具备本地 OnlyOffice 服务，因此开关关闭或未配置地址时，相关用例跳过，
 * 避免在无服务环境下强行挂载编辑器。
 */

/** OnlyOffice 文档服务地址（`VITE_ONLY_OFFICE_SERVER_URL`），未配置时为空串。 */
export const onlyOfficeServerUrl: string = (
  import.meta.env.VITE_ONLY_OFFICE_SERVER_URL ?? ""
)
  .toString()
  .trim();

/**
 * 是否运行 OnlyOffice 真实服务集成用例。
 *
 * 仅当开关显式为 `"true"` 且服务地址非空时启用；其余取值（未定义、`"false"`、
 * 空串）一律视为关闭。
 */
export const isOnlyOfficeServerEnabled: boolean =
  import.meta.env.VITE_ENABLE_ONLY_OFFICE_SERVER === "true" &&
  onlyOfficeServerUrl !== "";
