declare namespace API {
  type AppAddRequest = {
    initPrompt?: string;
  };

  type AppAdminUpdateRequest = {
    id?: number;
    appName?: string;
    cover?: string;
    priority?: number;
  };

  type AppDeployRequest = {
    appId?: number;
  };

  type AppUpdateRequest = {
    id?: number;
    appName?: string;
    cover?: string;
    updateTime?: string;
  };

  type AppVo = {
    id?: number;
    appName?: string;
    cover?: string;
    initPrompt?: string;
    codeGenType?: string;
    deployKey?: string;
    deployedTime?: string;
    priority?: number;
    userId?: number;
    createTime?: string;
    updateTime?: string;
    user?: UserVo;
  };

  type bizExceptionParams = {
    id: number;
  };

  type ChatHistory = {
    id?: number;
    message?: string;
    messageType?: string;
    appId?: number;
    userId?: number;
    createTime?: string;
    updateTime?: string;
    isDelete?: number;
  };

  type chatToGenCodeParams = {
    appId: number;
    prompt: string;
  };

  type deleteAppByAdminParams = {
    id: number;
  };

  type deleteAppParams = {
    id: number;
  };

  type DeleteRequest = {
    /** 待删除的 ID 列表，不能为空，单次最多 100 条 */
    ids: number[];
    /** 删除原因，可选，最长 200 字 */
    reason?: string;
    batch?: boolean;
  };

  type getAppVoByIdByAdminParams = {
    id: number;
  };

  type getAppVoByIdParams = {
    id: number;
  };

  type getImageParams = {
    filename: string;
  };

  type getInfo1Params = {
    id: number;
  };

  type getInfoParams = {
    id: number;
  };

  type getUserVoByIdParams = {
    id: number;
  };

  type listAppVoByPageByAdminParams = {
    id?: number;
    appName?: string;
    cover?: string;
    initPrompt?: string;
    codeGenType?: string;
    deployKey?: string;
    priority?: number;
    userId?: number;
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
  };

  type listGoodAppVoByPageParams = {
    id?: number;
    appName?: string;
    cover?: string;
    initPrompt?: string;
    codeGenType?: string;
    deployKey?: string;
    priority?: number;
    userId?: number;
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
  };

  type listMyAppVoByPageParams = {
    id?: number;
    appName?: string;
    cover?: string;
    initPrompt?: string;
    codeGenType?: string;
    deployKey?: string;
    priority?: number;
    userId?: number;
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
  };

  type listUserVoByPageParams = {
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
  };

  type LonginUserVo = {
    id?: number;
    userAccount?: string;
    userName?: string;
    userAvatar?: string;
    userProfile?: string;
    userRole?: string;
    createTime?: string;
    updateTime?: string;
  };

  type page1Params = {
    page: PageUser;
  };

  type page2Params = {
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
  };

  type page3Params = {
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
  };

  type page4Params = {
    page: PageChatHistory;
  };

  type PageChatHistory = {
    records?: ChatHistory[];
    pageNumber?: number;
    pageSize?: number;
    totalPage?: number;
    totalRow?: number;
    optimizeCountQuery?: boolean;
  };

  type pageParams = {
    /** 页码，从 1 开始，小于 1 时按 1 处理 */
    pageNum?: number;
    /** 每页条数，取值 1~100，越界时自动纠正 */
    pageSize?: number;
    /** 排序表达式，如 create_time desc；非法字符会被剔除 */
    orderBy?: string;
    /** 用户名关键字，模糊匹配 */
    keyword?: string;
  };

  type PageResultAppVo = {
    /** 总记录数 */
    total?: number;
    /** 当前页码 */
    pageNum?: number;
    /** 每页条数 */
    pageSize?: number;
    /** 当前页数据 */
    list?: AppVo[];
  };

  type PageResultString = {
    /** 总记录数 */
    total?: number;
    /** 当前页码 */
    pageNum?: number;
    /** 每页条数 */
    pageSize?: number;
    /** 当前页数据 */
    list?: string[];
  };

  type PageResultUsersVO = {
    /** 总记录数 */
    total?: number;
    /** 当前页码 */
    pageNum?: number;
    /** 每页条数 */
    pageSize?: number;
    /** 当前页数据 */
    list?: UsersVO[];
  };

  type PageResultUserVo = {
    /** 总记录数 */
    total?: number;
    /** 当前页码 */
    pageNum?: number;
    /** 每页条数 */
    pageSize?: number;
    /** 当前页数据 */
    list?: UserVo[];
  };

  type PageUser = {
    records?: User[];
    pageNumber?: number;
    pageSize?: number;
    totalPage?: number;
    totalRow?: number;
    optimizeCountQuery?: boolean;
  };

  type remove1Params = {
    id: number;
  };

  type removeParams = {
    id: number;
  };

  type ResultAppVo = {
    code?: number;
    message?: string;
    data?: AppVo;
    success?: boolean;
  };

  type ResultBoolean = {
    code?: number;
    message?: string;
    data?: boolean;
    success?: boolean;
  };

  type ResultInteger = {
    code?: number;
    message?: string;
    data?: number;
    success?: boolean;
  };

  type ResultLong = {
    code?: number;
    message?: string;
    data?: number;
    success?: boolean;
  };

  type ResultLonginUserVo = {
    code?: number;
    message?: string;
    data?: LonginUserVo;
    success?: boolean;
  };

  type ResultPageResultAppVo = {
    code?: number;
    message?: string;
    data?: PageResultAppVo;
    success?: boolean;
  };

  type ResultPageResultString = {
    code?: number;
    message?: string;
    data?: PageResultString;
    success?: boolean;
  };

  type ResultPageResultUsersVO = {
    code?: number;
    message?: string;
    data?: PageResultUsersVO;
    success?: boolean;
  };

  type ResultPageResultUserVo = {
    code?: number;
    message?: string;
    data?: PageResultUserVo;
    success?: boolean;
  };

  type ResultString = {
    code?: number;
    message?: string;
    data?: string;
    success?: boolean;
  };

  type ResultUsersVO = {
    code?: number;
    message?: string;
    data?: UsersVO;
    success?: boolean;
  };

  type ResultUserVo = {
    code?: number;
    message?: string;
    data?: UserVo;
    success?: boolean;
  };

  type serveDeployedResourceParams = {
    deployKey: string;
  };

  type ServerSentEventString = Record<string, any>;

  type serveStaticResourceParams = {
    deployKey: string;
  };

  type unexpectedExceptionParams = {
    index?: number;
  };

  type User = {
    id?: number;
    userAccount?: string;
    userPassword?: string;
    userName?: string;
    userAvatar?: string;
    userProfile?: string;
    userRole?: string;
    editTime?: string;
    createTime?: string;
    updateTime?: string;
    isDelete?: number;
  };

  type UserRegisterRequest = {
    userAccount?: string;
    userPassword?: string;
    checkPassword?: string;
  };

  type UsersVO = {
    /** 用户 ID */
    id?: number;
    /** 用户名 */
    name?: string;
    /** 邮箱 */
    email?: string;
    /** 状态 */
    status?: string;
    /** 创建时间 */
    createdAt?: string;
  };

  type UserVo = {
    id?: number;
    userAccount?: string;
    userName?: string;
    userAvatar?: string;
    userProfile?: string;
    userRole?: string;
    createTime?: string;
  };
}
