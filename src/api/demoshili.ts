// @ts-ignore
/* eslint-disable */
import request from "@/request";

/** 删除示例（含参数校验失败分支） 请求体 DeleteRequest 已封装：
- ids 为空 / 缺字段 → 400
- ids 含 0 或负数 → 400
- ids 超过 100 条 → 400
- ids 重复会自动去重，返回的 data 为去重后的条数
 DELETE /demo/delete */
export async function deleteUsingDelete(
  body: API.DeleteRequest,
  options?: { [key: string]: any }
) {
  return request<API.ResultInteger>("/demo/delete", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 1) 业务异常：直接抛，交给全局处理器 找不到数据时 throw new BizException(ErrorCode.DATA_NOT_FOUND, ...)，返回 10001 GET /demo/exception/biz */
export async function bizException(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.bizExceptionParams,
  options?: { [key: string]: any }
) {
  return request<API.ResultUsersVO>("/demo/exception/biz", {
    method: "GET",
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 3) 未预期异常：不要 catch，交给兜底 handler index 越界触发 IndexOutOfBoundsException，返回 50000 且不泄露堆栈 GET /demo/exception/unexpected */
export async function unexpectedException(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.unexpectedExceptionParams,
  options?: { [key: string]: any }
) {
  return request<API.ResultUsersVO>("/demo/exception/unexpected", {
    method: "GET",
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 2) 第三方异常：catch 后转成业务异常 捕获底层异常并转为 BizException，务必把原始异常作为 cause 传入 GET /demo/exception/wrap */
export async function wrapException(options?: { [key: string]: any }) {
  return request<API.ResultString>("/demo/exception/wrap", {
    method: "GET",
    ...(options || {}),
  });
}

/** 分页请求示例 分页三段式：
1. PageQuery 接参（pageNum / pageSize / orderBy 已自动纠正越界）
2. offset() + limit() 取当前页数据（真实项目替换为 service 查询）
3. PageResult.of(list, total, query) 包装后返回
 GET /demo/page */
export async function page3(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.page3Params,
  options?: { [key: string]: any }
) {
  return request<API.ResultPageResultUsersVO>("/demo/page", {
    method: "GET",
    params: {
      // pageNum has a default value: 1
      pageNum: "1",
      // pageSize has a default value: 10
      pageSize: "10",
      ...params,
    },
    ...(options || {}),
  });
}
