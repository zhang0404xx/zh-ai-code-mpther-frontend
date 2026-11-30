// @ts-ignore
/* eslint-disable */
import request from "@/request";

/** 此处后端没有提供注释 GET /health/check */
export async function check(options?: { [key: string]: any }) {
  return request<API.ResultString>("/health/check", {
    method: "GET",
    ...(options || {}),
  });
}

/** 此处后端没有提供注释 GET /health/page */
export async function page2(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.page2Params,
  options?: { [key: string]: any }
) {
  return request<API.ResultPageResultString>("/health/page", {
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
