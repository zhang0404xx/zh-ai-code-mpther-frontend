// @ts-ignore
/* eslint-disable */
import request from "@/request";

/** 分页查询用户 演示分页链路：
1. pageNum / pageSize 越界会被 PageQuery 自动纠正（页大小上限 100）
2. 响应体为 Result<PageResult<UserVO>>
3. keyword 为空时返回全部数据
 GET /users/page */
export async function page(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.pageParams,
  options?: { [key: string]: any }
) {
  return request<API.ResultPageResultUsersVO>("/users/page", {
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
