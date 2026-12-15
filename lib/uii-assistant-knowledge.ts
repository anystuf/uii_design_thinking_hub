import { isPedagogicalRequest, pedagogicalFallback } from "./uii-pedagogy";
/** Curated product facts for Gemini grounding and deterministic offline guidance. */
export type HubRole = "GUEST" | "STUDENT" | "LECTURER" | "MENTOR" | "ADMIN";
export type GuideTopic = {
  id:string; title:string; keys:readonly string[]; href:string; action:string;
  status:"available"|"demo"|"limited"; roles:readonly HubRole[];
  summary:string; steps:readonly string[];
};
const all:readonly HubRole[]=["GUEST","STUDENT","LECTURER","MENTOR","ADMIN"];
export const GUIDE_TOPICS:readonly GuideTopic[]=[
  {id:"classroom-start",title:"Find your first classroom task",keys:["what should i do first","my class","classroom pilot","first time","find my team","where is my assignment","lop hoc","viec dau tien"],href:"/classroom",action:"Open Classroom",status:"available",roles:all,summary:"If you are here for a class, use the classroom entry on the homepage or the lecturer-approved pilot guide. Sign in, then Classroom verifies your account, enrollments, teams and saved work before suggesting a next step. A link does not grant enrollment or teacher permissions. The pilot uses dedicated test accounts and teams only.",steps:["Open Classroom and sign in with your approved account","Follow the displayed next action; if your course or team is missing, ask your lecturer to check your enrollment or invitation","For the controlled First Findings pilot, use the lecturer-approved test team; save evidence before explicitly submitting a snapshot"]},
  {id:"why-design-thinking",title:"Why Design Thinking matters",keys:["why design thinking","why learn design thinking","why should i learn","tai sao design thinking","tai sao hoc tu duy thiet ke"],href:"/demo",action:"Try a Design Thinking exercise",status:"demo",roles:all,summary:"Design Thinking helps people understand real needs, explore alternatives and test assumptions before investing in a solution. It complements technical knowledge and is not a guarantee of success. The homepage offers a short optional problem-first scenario without saving academic progress.",steps:["Start with a real problem and listen to affected people","Use evidence to frame the problem, then explore and test alternative solutions","Revisit any mode when new evidence changes your understanding"]},
  {id:"about",title:"Giới thiệu UII và luồng sử dụng",
    keys:["gioi thieu","uii","la gi","website","bat dau","user flow","huong dan su dung","welcome"],
    href:"/",action:"Về trang chủ",status:"available",roles:all,
    summary:"UII Design Thinking Hub là nền tảng học tập thực hành Design Thinking: khám phá → học → luyện tập → tham gia dự án → nộp minh chứng → phản hồi → cải tiến. Năm chế độ Empathize, Define, Ideate, Prototype, Test có thể lặp lại.",
    steps:["Trang chủ giới thiệu phương pháp, khóa học và các hoạt động","/demo để học thử công khai, không lưu dữ liệu hay điểm LMS","/learn để đăng ký/đăng nhập nếu muốn ghi danh và lưu tiến độ thật"]},
  {id:"signup",title:"Đăng ký và lựa chọn vai trò mong muốn",
    keys:["dang ky","tao tai khoan","signup","vai tro","role","giang vien","co van","cap quyen","xac nhan email"],
    href:"/learn",action:"Đăng ký / đăng nhập",status:"available",roles:all,
    summary:"Chọn đăng ký ở /learn, cung cấp email, mật khẩu và vai trò mong muốn Sinh viên/Giảng viên/Cố vấn. Đây là nguyện vọng, không phải quyền truy cập. Tài khoản mới luôn được backend xác minh ở quyền STUDENT; quyền cao hơn phải được quản trị phê duyệt. Không có tự đăng ký ADMIN.",
    steps:["Trang chủ → Vào học → Chưa có tài khoản? Đăng ký","Chọn nguyện vọng và tạo tài khoản; xác nhận email nếu được yêu cầu","Đăng nhập lại. Nếu muốn giảng dạy hoặc cố vấn, liên hệ quản trị viên để xác minh quyền"]},
  {id:"login",title:"Đăng nhập và xử lý lỗi xác thực",
    keys:["dang nhap","login","email","mat khau","google","oauth","auth","xac minh","failed to fetch"],
    href:"/learn",action:"Vào màn hình đăng nhập",status:"available",roles:all,
    summary:"Đăng nhập tại /learn bằng email/mật khẩu. Google OAuth chỉ hiển thị nếu trường đã bật. Máy chủ thử nghiệm có thể phản hồi chậm sau khi ngủ; tuyệt đối không cung cấp mật khẩu cho chatbot.",
    steps:["Mở /learn, nhập email/mật khẩu đã đăng ký","Nếu vừa tạo tài khoản, kiểm tra email xác nhận","Nếu xác minh chậm, thử lại một lần; gửi mã lỗi cho quản trị nếu lỗi kéo dài"]},
  {id:"next-action",title:"Bước tiếp theo của sinh viên trong khóa học",
    keys:["buoc tiep theo","tiep theo","tiep tuc hoc","hoc tiep bai nay","lam gi sau khi hoc","next step","next action","learning journey","hoc roi lam gi","khong biet hoc gi","toi nen lam gi"],
    href:"/learn",action:"Mở hành trình học tập",status:"available",roles:["STUDENT","LECTURER","ADMIN"],
    summary:"Trong Course Overview, thẻ 'Bước tiếp theo dành cho bạn' đọc trạng thái ghi danh, các bài học hiện có và tiến độ đã lưu từ backend. Nếu chưa ghi danh sẽ hướng dẫn ghi danh; đã ghi danh sẽ mở bài chưa hoàn thành đầu tiên; nếu đã hoàn thành tất cả bài hiển thị sẽ liên kết sang Design Studio của đúng khóa để thực hành và lưu minh chứng. Không tự đoán tiến độ khi máy chủ không trả dữ liệu. Khi đang học, La bàn hỗ trợ học → luyện tập → vận dụng; các chế độ Design Thinking không phải thứ tự bắt buộc.",
    steps:["Đăng nhập → mở Khóa học → chọn một khóa học","Xem thẻ Bước tiếp theo ở Course Overview và chọn hành động chính","Học bài, làm bài luyện tập và đánh dấu hoàn thành để lưu tiến độ; quay lại Course Overview để tiếp tục bài chưa xong","Sau khi hoàn thành, đến Design Studio → áp dụng, lưu minh chứng và xin giảng viên phản hồi"]},
  {id:"courses",title:"Khóa học và ghi danh",
    keys:["khoa hoc","course","ghi danh","enroll","bai giang","tiep tuc","hoc video","lecture","catalog"],
    href:"/learn",action:"Khám phá khóa học",status:"available",roles:all,
    summary:"Thư viện khóa học thật chứa các khóa được công bố. Sinh viên có thể ghi danh và mở nội dung, video, bài luyện tập, đánh dấu hoàn thành. Dữ liệu khóa mẫu trên /demo không tự xuất hiện trong tài khoản học viên.",
    steps:["Đăng nhập để lưu tiến độ, mở Khóa học","Tìm khóa đã công bố, chọn khóa → dùng thẻ Bước tiếp theo để ghi danh hoặc mở bài chưa hoàn thành","Học, luyện tập và đánh dấu hoàn thành → khi đã hoàn tất, nhấn Đến Design Studio để vận dụng"]},
  {id:"practice",title:"Quiz, tự luận và nhiệm vụ dự án",
    keys:["quiz","bai tap","luyen tap","trac nghiem","assessment","practice","tu luan","exercise"],
    href:"/learn",action:"Vào Luyện tập",status:"available",roles:all,
    summary:"Bài tập thật nằm trong bài học. Quiz được chấm tự động; tự luận hoặc dự án được đánh giá theo quyền. Bài học không có bài tập là trạng thái hợp lệ khi giảng viên chưa công bố.",
    steps:["Khóa học → mở bài học đã ghi danh","kéo tới mục Luyện tập và bài tập, đọc yêu cầu","Nộp và xem điểm hoặc chờ phản hồi từ giảng viên"]},
  {id:"content-console",title:"Console biên tập khóa học và thời lượng",
    keys:["sua thoi luong","chinh sua thoi luong","sua thong tin khoa hoc","edit course","course overview","console","cms","wordpress","chinh sua khoa hoc","thoi luong bai hoc","course editor"],
    href:"/console",action:"Mở Console biên tập",status:"limited",roles:["LECTURER","ADMIN"],
    summary:"UII có Content Console tại /console cho Giảng viên/Quản trị viên, quản lý tiêu đề, mô tả, trình độ, trạng thái nháp/công bố/lưu trữ và từng bài học. Tổng số phút trong Course Overview là tổng durationMinutes của các bài được tải cho người xem, không phải số nhập tay của khóa học; cần sửa thời lượng từng bài và lưu. Console trên branch ứng viên mới, có thể chưa chạy trên staging cố định cho tới khi backend được đồng bộ.",
    steps:["Đăng nhập vai trò Giảng viên/Quản trị viên đã xác minh → Console → Khóa học","Chọn khóa học hoặc Tạo khóa học → sửa tên/mô tả/trình độ → Lưu","Trong Chương trình học chọn Chỉnh sửa bài học → nhập Thời lượng (phút) → Lưu bài học","Mở /learn?course=... để kiểm tra Course Overview; chỉ công bố khi nội dung đã sẵn sàng"]},
  {id:"send-announcement",title:"Đăng thông báo cho sinh viên",
    keys:["dang thong bao","gui thong bao","tao thong bao","post notification","send announcement","compose announcement","lecturer announcement","thong bao cho lop","thong bao cho khoa hoc"],
    href:"/console",action:"Soạn thông báo ở Console",status:"limited",roles:["LECTURER","ADMIN"],
    summary:"Trong Console → Thông báo, giảng viên chọn khóa mình sở hữu và gửi tiêu đề/nội dung tới người đã ghi danh. ADMIN có thể gửi thông báo toàn nền tảng. Thông báo xuất hiện trong /notifications; không phải email, không có lên lịch hoặc bản nháp máy chủ. API gửi mới đòi hỏi Render staging cập nhật đúng phiên bản; lỗi 404 là API chưa được deploy, không có thông báo nào được gửi.",
    steps:["Đăng nhập với quyền Giảng viên/Quản trị và mở /console → Thông báo","Chọn khóa học hoặc đối tượng được phép, soạn tiêu đề/nội dung có hành động rõ ràng","Kiểm tra bản xem trước → Gửi thông báo → chỉ coi đã gửi khi hiện số người nhận","Người học đăng nhập /notifications để đọc và mở liên kết về khóa học"]},
  {id:"authoring",title:"Giảng viên tạo khóa học và bài tập",
    keys:["tao khoa hoc","tao bai tap","giang day","lecturer","authoring","soan bai","cong bo","quiz builder"],
    href:"/console",action:"Mở Console biên tập",status:"available",roles:["LECTURER","ADMIN"],
    summary:"Tài khoản đã được cấp quyền Giảng viên/Quản trị có thể tạo khóa học, bài học và bài tập. Có mẫu quiz 5 câu, tự luận và dự án để chỉnh sửa; nạp mẫu không tự lưu hoặc công bố.",
    steps:["Đăng nhập với quyền và mở Console → Khóa học → Tạo khóa học nháp","Điền thông tin khóa, sửa thời lượng từng bài học và công bố khi sẵn sàng","Tạo quiz/bài tập trong phần Luyện tập của khóa học, xem trước trước khi công bố"]},
  {id:"grading",title:"Chấm bài và rubric",
    keys:["cham","diem","rubric","feedback","danh gia","review","nhan xet","grading"],
    href:"/review",action:"Đánh giá bài nộp",status:"available",roles:["LECTURER","ADMIN"],
    summary:"Giảng viên được phân quyền có thể xem bài đang chờ, chấm tự luận và sử dụng rubric cho bài dự án. Sinh viên chỉ xem kết quả của mình trong Khóa học và Thông báo.",
    steps:["Giảng viên mở Khóa học → Bài đã nộp hoặc Đánh giá bài nộp","Chọn bài theo quyền, ghi điểm/nhận xét","Sinh viên xem Lịch sử bài làm hoặc Thông báo để cải tiến"]},
  {id:"studio",title:"Design Studio và dự án nhóm",
    keys:["studio","du an","project","nhom","empathize","define","ideate","prototype","test","persona","hwm","how might we","tiep tuc du an","studio huong dan","bat dau du an","studio guide","loi choi","game hoa studio","self guided"],
    href:"/studio",action:"Mở Design Studio",status:"available",roles:all,
    summary:"Design Studio có thẻ 'Khám phá theo nhịp của bạn' gợi ý MỘT hành động tiếp theo dựa trên dữ liệu thật: chọn thử thách đã công bố, mở nhóm đã tham gia, tạo nhóm mới nếu chưa có, tiếp tục bản nháp, làm hoạt động hoặc lưu minh chứng sau khi hoàn thành. Gợi ý có thể thu gọn, ví dụ mô phỏng và bảng cộng tác nâng cao được gấp gọn để giảm nhiễu. Người học có thể chuyển giữa Empathize, Define, Ideate, Prototype, Test bất cứ lúc nào; không có bảng xếp hạng hay yêu cầu điểm số. Nếu API chưa có dữ liệu thật thì không tự tạo tiến độ giả.",
    steps:["Đăng nhập → Design Studio, chọn đúng khóa đã ghi danh","Xem gợi ý đầu trang → chọn một thử thách, mở nhóm của mình hoặc tạo nhóm nếu chưa có","Theo gợi ý để mở hoạt động, trả lời câu hỏi nhỏ và lưu nháp trên máy chủ","Khi hoàn thành, lưu minh chứng dự án, xin phản hồi và cải tiến; nếu không muốn được dẫn dắt thì Thu gọn hướng dẫn và tự khám phá"]},
  {id:"community",title:"Cộng đồng UII: hỏi đáp như Quora và trưng bày dự án",
    keys:["cong dong","quora","mang xa hoi","hoi dap","dat cau hoi","dang cau hoi","tra loi","tra loi huu ich","binh chon","upvote","thao luan","bai dang","community","forum","hoi dap 404","community questions","loi cong dong"],
    href:"/community",action:"Mở Hỏi đáp cộng đồng",status:"limited",roles:all,
    summary:"UII có mục Cộng đồng gồm hai khu vực khác nhau: Hỏi đáp nội bộ (chủ đề theo Empathize, Define, Ideate, Prototype, Test hoặc hỏi chung; thành viên đăng nhập có thể đặt câu hỏi, trả lời, bình chọn hữu ích, chủ câu hỏi hoặc ADMIN có thể chọn câu trả lời) và trưng bày dự án đã được duyệt. Hỏi đáp cần backend/migration mới; HTTP 404 tại /community/questions nghĩa là frontend đã được triển khai nhưng backend Render chưa có route tương ứng (lỗi phiên bản, không phải lỗi tài khoản). Không thử tải lại liên tục; xem dự án cộng đồng hoặc Studio trong khi quản trị đồng bộ backend và database. Không nhúng hoặc đăng chéo lên Quora. Thảo luận riêng dự án vẫn ở Studio.",
    steps:["Đăng nhập → mở Cộng đồng → Hỏi đáp cùng cộng đồng","Tìm kiếm hoặc lọc giai đoạn → Đặt câu hỏi → điền tiêu đề, chủ đề, bối cảnh → Đăng câu hỏi","Mở câu hỏi để đọc và gửi câu trả lời; chủ câu hỏi có thể chọn câu trả lời hữu ích","Muốn xuất hiện ở mục Dự án được chia sẻ: nhóm hoàn thành dự án, nộp minh chứng, được giảng viên duyệt; sau đó chủ dự án mở /community → Đăng dự án đã duyệt, ghi giới thiệu rồi xác nhận công bố (không tự động đăng)"]},
  {id:"first-findings",title:"Activity 2 — First Findings and safe evidence saving",
    keys:["first findings","activity 2","13 answers","recheck saved evidence","could not confirm the save","unsaved answers","save activity 2"],
    href:"/classroom/first-findings",action:"Open First Findings",status:"limited",roles:["STUDENT"],
    summary:"First Findings asks your team to investigate two real problems and its resources and constraints. The answer count is worksheet progress, not saved learning progress. Unsaved answers remain in the open page after a failed save; they are not an offline or cloud backup. Only server-confirmed evidence is saved, and saving evidence does not submit it for assessment. Actual availability depends on the authenticated API and team permissions.",
    steps:["Open Classroom and select Activity 2 with your authorized team","Answer the prompts in any order. Use the optional example and avoid personally identifying interview data","Save Activity 2 Evidence when all thirteen answers are filled; wait for confirmation","If the save is uncertain, keep the page open and choose Recheck saved evidence before retrying","Continue to Evidence & Submission, attach the one-slide summary, select the evidence version and explicitly submit a snapshot"]},
  {id:"evidence",title:"Nộp minh chứng và tải tệp",
    keys:["minh chung","evidence","upload","tep","file","tai len","nop bai","submission"],
    href:"/evidence",action:"Mở Minh chứng & phản hồi",status:"available",roles:["STUDENT","LECTURER","MENTOR","ADMIN"],
    summary:"Minh chứng dự án được quản lý theo quyền. Chọn đúng dự án/nhóm trước khi tải lên và nộp; phản hồi có thể xuất hiện trong đánh giá hoặc thông báo.",
    steps:["Mở Minh chứng & phản hồi sau khi tham gia đúng dự án","Chọn dự án, tải tệp và điền ghi chú","Nộp theo hướng dẫn, theo dõi phản hồi"]},
  {id:"focus",title:"La bàn học tập, Focus Mode và XP",
    keys:["focus","adhd","tap trung","la ban","xp","game","gamify","con tro","mot viec"],
    href:"/learn",action:"Mở La bàn học tập",status:"available",roles:all,
    summary:"Trong Course Player có La bàn Design Thinking và chế độ Learn → Practice → Apply. Focus Mode chỉ hiển thị từng nhiệm vụ để giảm xao nhãng. XP thật tính từ bài học/quiz đã ghi nhận, không phải demo.",
    steps:["Mở một bài học đã ghi danh","Bật Chế độ tập trung để chỉ xem một bước","Hoàn thành một nhiệm vụ rồi chuyển bước hoặc thoát Focus Mode"]},
  {id:"progress",title:"Tiến độ học cá nhân",
    keys:["tien do hoc","my progress","da hoc","hoan thanh","bao nhieu","phan tram","tien do cua toi"],
    href:"/dashboard",action:"Xem tiến độ thật",status:"available",roles:all,
    summary:"Chỉ báo cáo tiến độ học sau khi xác minh tài khoản và đọc API có phân quyền. Dashboard hiển thị khóa đang học, tỷ lệ hoàn thành, bài tiếp theo khi dữ liệu có sẵn.",
    steps:["Đăng nhập và mở Tổng quan","Xem khóa đã ghi danh và tỷ lệ hoàn thành","Nếu backend chưa trả dữ liệu, chatbot sẽ nói rõ không xác minh được, không đoán %"]},
  {id:"notices",title:"Thông báo và thời hạn",
    keys:["thong bao","notification","deadline","han nop","nhan xet moi"],
    href:"/notifications",action:"Mở Thông báo",status:"available",roles:all,
    summary:"Thông báo tổng hợp phản hồi và thay đổi cần theo dõi. Hạn bài tập chính xác nằm ở từng bài học được giao.",
    steps:["Đăng nhập và mở Thông báo","Chọn thông báo để xem nội dung liên quan","Kiểm tra hạn nộp thực trong bài tập, không dùng ngày sự kiện demo"]},
  {id:"demo",title:"Tham quan và bài tập Demo",
    keys:["demo","mock","hoc thu","mau","trai nghiem","thu bai"],
    href:"/demo",action:"Thử bài học mẫu",status:"demo",roles:all,
    summary:"Trang /demo có 6 khóa học mẫu, 36 hoạt động, 8 dự án minh họa, 10 công cụ. Mọi dữ liệu như sự kiện và lời nhận xét đều là Demo, không phải dữ liệu thật. Quiz và phản tư trên demo không lưu vào LMS.",
    steps:["Mở /demo để học thử miễn phí không cần tài khoản","Chọn khóa học hoặc một công cụ, thử hoạt động","Chuyển sang /learn để tạo tài khoản và học thật"]},
  {id:"admin",title:"Quản trị và phân quyền",
    keys:["quan tri","admin","cap quyen","duyet giang vien","role approval","quan ly tai khoan"],
    href:"/admin",action:"Mở Quản trị",status:"limited",roles:["ADMIN"],
    summary:"Trang Quản trị hiện xem danh sách tài khoản và vai trò thực. Chưa có giao diện phê duyệt yêu cầu Lecturer/Mentor tích hợp; cấp quyền phải theo quy trình quản trị được ủy quyền. Chọn vai trò khi đăng ký không đổi quyền backend.",
    steps:["Dùng tài khoản ADMIN do nhà trường cấp","Mở Quản trị và xem tài khoản/role đã xác minh","Cấp quyền thông qua quy trình quản trị được phê duyệt, không dùng metadata do người dùng tự nhập"]},
  {id:"status",title:"Tình trạng phát triển nền tảng",
    keys:["trang thai he thong","tien do website","product status","roadmap","beta","release","san pham","trang web hien tai","phat trien den dau"],
    href:"/",action:"Về trang giới thiệu",status:"limited",roles:all,
    summary:"UII đang ở giai đoạn xây dựng và nghiệm thu. Homepage và demo hoạt động như bản giới thiệu; LMS có đăng nhập, khóa học, bài tập, studio, minh chứng, đánh giá và hướng dẫn nhưng cần nghiệm thu thực tế với tài khoản thật. Chỉ dùng API Gemini nếu có GEMINI_API_KEY ở server. Không thể xác nhận CI hay tiến độ phát hành trực tiếp chỉ từ bài chat.",
    steps:["Có thể trải nghiệm trang chủ và /demo công khai","Các chức năng thật phụ thuộc quyền và dữ liệu hiện có, cần UAT trước khi phát hành chính thức","Để biết build/CI hiện tại cần tra GitHub Actions hoặc Vercel, không dựa vào mô tả tĩnh"]},
];

export function normalizeGuide(input:string):string {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d").replace(/\s+/g," ").trim();
}
export function isPersonalProgress(question:string):boolean {
  const q=normalizeGuide(question);
  return /(tien do|progress|hoan thanh|da hoc|bao nhieu bai|phan tram)/.test(q)
    && !/(trang web|platform|he thong|website|san pham|phat trien|roadmap|product|uii)/.test(q);
}
export function isProductStatus(question:string):boolean {
  const q=normalizeGuide(question);
  return /(tien do|status|trang thai|phat trien|release|roadmap|chinh thuc)/.test(q)
    && /(trang web|platform|he thong|website|san pham|product|uii|tinh nang|phat trien|release)/.test(q);
}
export function findGuideTopics(question:string,role:HubRole,count=5):GuideTopic[] {
  const q=normalizeGuide(question);
  const items=GUIDE_TOPICS.filter(t=>t.roles.includes(role)||t.roles.includes("GUEST"))
    .map(t=>({t,score:t.keys.reduce((sum,k)=>{
      const key=normalizeGuide(k);
      return sum+(q.includes(key)?key.includes(" ")?8:5:0);
    },0)})).sort((a,b)=>b.score-a.score);
  const found=items.filter(x=>x.score>0).slice(0,count).map(x=>x.t);
  return found.length?found:GUIDE_TOPICS.filter(t=>["about","courses","demo"].includes(t.id));
}
export type GuideReply={text:string;links:{href:string;label:string}[]};
export function deterministicGuide(query:string,role:HubRole,path="/"):GuideReply {
  const normalized=normalizeGuide(query);
  if(normalized.includes("why design thinking") || normalized.includes("why learn design thinking")) { const topic=GUIDE_TOPICS.find(t=>t.id==="why-design-thinking")!; return {text:topic.summary+"\n\n"+topic.steps.map((s,i)=>(i+1)+". "+s).join("\n"),links:[{href:topic.href,label:topic.action}]}; }
  if(normalized.includes("what should i do first") || normalized.includes("classroom pilot") || normalized.includes("find my team") || normalized.includes("where is my assignment")) { const topic=GUIDE_TOPICS.find(t=>t.id==="classroom-start")!; return {text:topic.summary+"\n\n"+topic.steps.map((s,i)=>(i+1)+". "+s).join("\n"),links:[{href:topic.href,label:topic.action},{href:"/pilot",label:"Read the controlled pilot guide"}]}; }
  if(isPedagogicalRequest(query) && !/(cong dong|quora|hoi dap|dat cau hoi|dang cau hoi|bai dang|binh chon|upvote|thao luan)/.test(normalizeGuide(query)))return {text:pedagogicalFallback(query),links:[{href:"/demo",label:"Thử hoạt động học tập"}]};
  if(isPersonalProgress(query))return {text:"Mình chỉ có thể thông báo tiến độ cá nhân sau khi tài khoản và dữ liệu được xác thực. Hãy đăng nhập và xem Tổng quan hoặc Khóa học; mình sẽ không tự đoán điểm hoặc phần trăm.",links:[{href:"/dashboard",label:"Xem tiến độ thật"}]};
  const matched=findGuideTopics(query,role,3);
  const chosen=isProductStatus(query)?GUIDE_TOPICS.find(t=>t.id==="status")!:matched[0];
  const steps=chosen.steps.map((s,i)=>(i+1)+". "+s).join("\n");
  const contextual=path.startsWith("/demo")?"\nBạn đang ở khu demo, không có điểm LMS thật.":"";
  return {text:chosen.summary+"\n\nCách thực hiện:\n"+steps+contextual,
    links:[{href:chosen.href,label:chosen.action}]};
}
export function buildAIKnowledge(question:string,role:HubRole,path:string):string {
  return "Trang: "+path+"\nVai trò xác minh: "+role+
    "\nCác chức năng UII (KHÔNG tự suy đoán quyền, dữ liệu, đường dẫn):\n"+
    findGuideTopics(question,role,6).map(t=>t.title+" ["+t.status+"] "+t.summary+
      "\nCách làm: "+t.steps.join(" → ")+"\nĐường dẫn: "+t.href).join("\n\n");
}
