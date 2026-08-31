"use strict";

/* =========================================================
 * AI LÀ TRIỆU PHÚ
 * 500 CÂU HỎI
 * Mirai / FCA
 Vui lòng không thay đổi credit
 * ========================================================= */

module.exports.config = {
    name: "trieuphu",
    version: "5.0.0",
    hasPermssion: 0,
    credits: "HungPrcd",
    description: "AI LÀ TRIỆU PHÚ - 500 câu hỏi",
    commandCategory: "GAME",
    usages: "",
    cooldowns: 5
};

const fs = require("fs-extra");
const path = require("path");

/* =========================================================
 * CẤU HÌNH
 * ========================================================= */

const PRIZES = [
    100000,
    200000,
    300000,
    500000,
    1000000,
    2000000,
    5000000,
    10000000,
    20000000,
    30000000,
    50000000,
    100000000,
    250000000,
    500000000,
    1000000000
];

const SAFE_LEVELS = {
    5: 1000000,
    10: 30000000
};

const LETTERS = ["A", "B", "C", "D"];

const games = new Map();

/* =========================================================
 * 500 CÂU HỎI
 *
 * Format:
 * câu hỏi|đáp án đúng|A|B|C|D
 * ========================================================= */

const RAW_QUESTIONS = [

/* ===================== 1 - 50 ===================== */

"Thủ đô của Việt Nam là gì?|A|Hà Nội|Huế|Đà Nẵng|Hải Phòng",
"1 + 1 bằng bao nhiêu?|B|1|2|3|4",
"Hành tinh gần Mặt Trời nhất là gì?|C|Trái Đất|Sao Hỏa|Sao Thủy|Sao Kim",
"Một tuần có bao nhiêu ngày?|D|5|6|7|8",
"Loài vật nào thường được gọi là chúa sơn lâm?|B|Sư tử|Hổ|Voi|Báo",
"Nước nào có hình dạng giống chiếc ủng?|B|Pháp|Ý|Đức|Tây Ban Nha",
"Tác giả Truyện Kiều là ai?|A|Nguyễn Du|Nguyễn Trãi|Nam Cao|Xuân Diệu",
"Trộn màu đỏ và vàng tạo ra màu gì?|D|Xanh|Tím|Nâu|Cam",
"Đại dương lớn nhất thế giới là gì?|A|Thái Bình Dương|Đại Tây Dương|Ấn Độ Dương|Bắc Băng Dương",
"Một năm thông thường có bao nhiêu tháng?|B|10|12|11|13",
"Ký hiệu hóa học Au là nguyên tố nào?|C|Bạc|Sắt|Vàng|Đồng",
"Chúng ta đang sống trên hành tinh nào?|D|Sao Kim|Sao Hỏa|Sao Mộc|Trái Đất",
"Loài vật nào có vòi?|A|Voi|Hươu|Ngựa|Hổ",
"Thành phố nào thường được gọi là thành phố ánh sáng?|B|London|Paris|Tokyo|Seoul",
"Mặt Trời mọc ở hướng nào?|C|Tây|Nam|Đông|Bắc",
"Thủ đô của Nhật Bản là gì?|A|Tokyo|Osaka|Kyoto|Hiroshima",
"Loài vật nào đẻ trứng?|D|Mèo|Chó|Bò|Gà",
"Nước đóng băng ở nhiệt độ bao nhiêu độ C?|A|0|10|50|100",
"Kim tự tháp Giza nằm ở quốc gia nào?|C|Mexico|Peru|Ai Cập|Ấn Độ",
"Quốc kỳ Việt Nam có màu nền gì?|B|Xanh|Đỏ|Vàng|Trắng",
"Con người có bao nhiêu ngón tay trên hai bàn tay?|D|8|9|11|10",
"Hành tinh được gọi là hành tinh đỏ là gì?|A|Sao Hỏa|Sao Kim|Sao Mộc|Sao Thủy",
"Thủ đô của Pháp là gì?|C|Rome|Berlin|Paris|Madrid",
"Loài cây nào cho quả dừa?|B|Xoài|Dừa|Cam|Ổi",
"Nước nào nổi tiếng với tháp Eiffel?|A|Pháp|Ý|Anh|Đức",
"Tam giác có bao nhiêu cạnh?|D|2|4|5|3",
"Con vật nào thường được nuôi để lấy sữa?|C|Hổ|Mèo|Bò|Cá",
"Tháng đầu tiên trong năm là tháng nào?|A|Tháng 1|Tháng 2|Tháng 3|Tháng 12",
"Việt Nam nằm ở châu lục nào?|B|Châu Âu|Châu Á|Châu Phi|Châu Mỹ",
"Thủ đô của Trung Quốc là gì?|D|Thượng Hải|Thâm Quyến|Quảng Châu|Bắc Kinh",
"Ngôi sao trung tâm của Hệ Mặt Trời là gì?|A|Mặt Trời|Mặt Trăng|Sao Hỏa|Sao Kim",
"Con vật nào được biết đến với khả năng đổi màu?|C|Voi|Hổ|Tắc kè|Ngựa",
"Một giờ có bao nhiêu phút?|B|30|60|90|120",
"Một phút có bao nhiêu giây?|D|30|45|90|60",
"Quốc gia nào nổi tiếng với núi Phú Sĩ?|A|Nhật Bản|Hàn Quốc|Trung Quốc|Thái Lan",
"Thủ đô của Thái Lan là gì?|C|Phuket|Pattaya|Bangkok|Chiang Mai",
"Con vật nào được xem là biểu tượng của nước Úc?|B|Hổ|Kangaroo|Voi|Gấu Bắc Cực",
"Loài cây nào thường có gai và sống ở vùng khô hạn?|D|Lúa|Sen|Tre|Xương rồng",
"Biển lớn nhất Việt Nam giáp với đại dương nào?|A|Thái Bình Dương|Đại Tây Dương|Bắc Băng Dương|Nam Đại Dương",
"Màu của lá cây thường là gì?|C|Đỏ|Xanh dương|Xanh lá|Tím",
"Quốc gia nào có thủ đô Seoul?|B|Nhật Bản|Hàn Quốc|Trung Quốc|Mông Cổ",
"Con vật nào có cổ rất dài?|A|Hươu cao cổ|Voi|Hổ|Ngựa",
"Trái Đất quay quanh vật thể nào?|D|Mặt Trăng|Sao Hỏa|Sao Kim|Mặt Trời",
"Ngày Quốc khánh Việt Nam là ngày nào?|C|30/4|2/9|1/5|20/11",
"Đơn vị đo chiều dài phổ biến là gì?|A|Mét|Lít|Kilôgam|Giây",
"Loài chim nào không biết bay?|B|Đại bàng|Đà điểu|Chim sẻ|Chim én",
"Thủ đô của Anh là gì?|D|Manchester|Liverpool|Birmingham|London",
"Đất nước hình chiếc lá phong là nước nào?|A|Canada|Mỹ|Brazil|Mexico",
"Con người hít vào khí gì để duy trì sự sống?|C|Carbon dioxide|Helium|Oxy|Nitơ",

/* ===================== 51 - 100 ===================== */

"Nhạc cụ có phím đen trắng phổ biến là gì?|A|Đàn piano|Đàn violin|Sáo|Trống",
"Thủ đô của Ý là gì?|B|Milan|Rome|Venice|Naples",
"Châu lục lớn nhất thế giới là gì?|D|Châu Phi|Châu Âu|Châu Mỹ|Châu Á",
"Kim loại nào có ký hiệu Fe?|C|Vàng|Đồng|Sắt|Bạc",
"Loài vật nào được mệnh danh là vua của muôn loài?|A|Sư tử|Hổ|Voi|Báo",
"7 x 8 bằng bao nhiêu?|D|54|48|64|56",
"Thủ đô của Nga là gì?|B|Saint Petersburg|Moscow|Kazan|Sochi",
"Người Việt Nam sử dụng chữ viết nào hiện nay?|C|Chữ Hán|Chữ Nôm|Chữ Quốc ngữ|Chữ Phạn",
"Trái Đất có bao nhiêu vệ tinh tự nhiên lớn?|A|1|2|3|4",
"Vệ tinh tự nhiên của Trái Đất là gì?|D|Sao Hỏa|Sao Kim|Mặt Trời|Mặt Trăng",
"Loài cá lớn nhất thế giới là gì?|B|Cá voi xanh|Cá mập voi|Cá ngừ|Cá kiếm",
"Thủ đô của Đức là gì?|C|Munich|Hamburg|Berlin|Frankfurt",
"Nhân vật Harry Potter được tạo ra bởi nhà văn nào?|A|J.K. Rowling|Stephen King|Dan Brown|George Orwell",
"Loài vật nào nổi tiếng với khả năng ngủ đông?|D|Gà|Cá|Ngựa|Gấu",
"Amazon là tên của một con sông nổi tiếng ở đâu?|B|Châu Âu|Nam Mỹ|Châu Phi|Châu Á",
"Đỉnh núi cao nhất thế giới là gì?|C|K2|Fansipan|Everest|Mont Blanc",
"Fansipan thuộc tỉnh nào của Việt Nam?|A|Lào Cai|Yên Bái|Sơn La|Hà Giang",
"Việt Nam có bao nhiêu vùng biển chính theo cách gọi phổ biến?|D|1|2|4|3",
"Đồng bằng sông Cửu Long còn được gọi là gì?|B|Đồng bằng Bắc Bộ|Đồng bằng Nam Bộ|Tây Nguyên|Đông Nam Bộ",
"Thành phố Hồ Chí Minh trước đây có tên là gì?|C|Hà Nội|Đà Nẵng|Sài Gòn|Gia Định",
"Nhà thơ nào viết bài thơ Tây Tiến?|A|Quang Dũng|Tố Hữu|Xuân Diệu|Huy Cận",
"Chiến thắng Điện Biên Phủ diễn ra năm nào?|D|1945|1950|1956|1954",
"Hiệp định Genève về Đông Dương được ký năm nào?|B|1950|1954|1960|1975",
"Ngày Giải phóng miền Nam là ngày nào?|C|2/9|27/7|30/4|1/5",
"Quốc ca Việt Nam có tên là gì?|A|Tiến quân ca|Diệt phát xít|Lên đàng|Như có Bác Hồ",
"Tác giả bài Tiến quân ca là ai?|D|Phạm Tuyên|Trịnh Công Sơn|Văn Cao|Hoàng Việt",
"Thủ đô của Lào là gì?|B|Phnom Penh|Vientiane|Yangon|Naypyidaw",
"Thủ đô Campuchia là gì?|C|Bangkok|Hà Nội|Phnom Penh|Vientiane",
"Thủ đô Singapore là gì?|A|Singapore|Kuala Lumpur|Jakarta|Manila",
"Thủ đô Malaysia là gì?|D|Penang|Johor Bahru|Malacca|Kuala Lumpur",
"Thủ đô Indonesia là gì?|B|Bali|Jakarta|Bandung|Surabaya",
"Thủ đô Philippines là gì?|C|Cebu|Davao|Manila|Quezon",
"Thủ đô Myanmar là gì?|A|Naypyidaw|Yangon|Mandalay|Bagan",
"Thủ đô Ấn Độ là gì?|D|Mumbai|Kolkata|Chennai|New Delhi",
"Thủ đô Australia là gì?|B|Sydney|Canberra|Melbourne|Perth",
"Thủ đô Brazil là gì?|C|Rio de Janeiro|São Paulo|Brasília|Salvador",
"Thủ đô Argentina là gì?|A|Buenos Aires|Cordoba|Rosario|Mendoza",
"Thủ đô Canada là gì?|D|Toronto|Vancouver|Montreal|Ottawa",
"Thủ đô Mỹ là gì?|B|New York|Washington D.C.|Los Angeles|Chicago",
"Thủ đô Mexico là gì?|C|Cancun|Monterrey|Mexico City|Tijuana",
"Thủ đô Ai Cập là gì?|A|Cairo|Alexandria|Giza|Luxor",
"Thủ đô Nam Phi là gì?|D|Johannesburg|Durban|Cape Town|Pretoria",
"Thủ đô Kenya là gì?|B|Mombasa|Nairobi|Kisumu|Nakuru",
"Thủ đô Pháp nằm bên dòng sông nào?|C|Rhône|Loire|Seine|Garonne",
"Tháp nghiêng nổi tiếng nằm ở thành phố nào của Ý?|A|Pisa|Rome|Milan|Turin",
"Đấu trường Colosseum nằm ở đâu?|D|Paris|Athens|Madrid|Rome",
"Acropolis nổi tiếng nằm ở thành phố nào?|B|Rome|Athens|Berlin|Vienna",
"Nhà hát Opera Sydney nằm ở quốc gia nào?|C|New Zealand|Canada|Australia|Anh",

/* ===================== 101 - 150 ===================== */

"Nguyên tố có ký hiệu O là gì?|A|Oxy|Vàng|Sắt|Bạc",
"Nguyên tố có ký hiệu H là gì?|B|Heli|Hydro|Hafni|Thủy ngân",
"CO2 là công thức của chất nào?|D|Oxy|Nước|Methane|Carbon dioxide",
"H2O là công thức hóa học của gì?|C|Oxy|Muối|Nước|Hydro",
"NaCl thường được gọi là gì?|A|Muối ăn|Đường|Bột mì|Vôi",
"pH bằng 7 thường biểu thị môi trường gì?|D|Axit mạnh|Bazơ mạnh|Axit yếu|Trung tính",
"DNA có vai trò chính gì?|B|Tạo ánh sáng|Lưu trữ thông tin di truyền|Tiêu hóa thức ăn|Vận chuyển oxy",
"Đơn vị cơ bản của sự sống là gì?|C|Mô|Cơ quan|Tế bào|Protein",
"Cơ quan nào bơm máu trong cơ thể?|A|Tim|Phổi|Gan|Thận",
"Cơ quan nào chịu trách nhiệm chính về hô hấp?|D|Gan|Tim|Dạ dày|Phổi",
"Cơ quan lớn nhất của cơ thể người là gì?|B|Gan|Da|Phổi|Não",
"Con người thường có bao nhiêu cặp nhiễm sắc thể?|C|21|22|23|24",
"Vitamin nào thường được cơ thể tổng hợp khi tiếp xúc ánh nắng?|A|Vitamin D|Vitamin C|Vitamin B12|Vitamin K",
"Vitamin C có nhiều trong loại quả nào?|D|Chuối|Dừa|Nho|Cam",
"Máu có màu đỏ chủ yếu do chất nào?|B|Melanin|Hemoglobin|Insulin|Collagen",
"Hệ Mặt Trời thuộc thiên hà nào?|C|Andromeda|Tam Giác|Ngân Hà|Sombrero",
"Ánh sáng truyền trong chân không với tốc độ xấp xỉ bao nhiêu?|A|300.000 km/s|30.000 km/s|3.000 km/s|300 km/s",
"Nước sôi ở nhiệt độ bao nhiêu độ C ở áp suất chuẩn?|D|50|90|110|100",
"Âm thanh không thể truyền qua môi trường nào?|B|Nước|Chân không|Không khí|Kim loại",
"Lực hút của Trái Đất gọi là gì?|C|Lực đàn hồi|Lực ma sát|Trọng lực|Lực điện",
"Đơn vị đo cường độ dòng điện là gì?|A|Ampere|Volt|Ohm|Watt",
"Đơn vị đo điện áp là gì?|D|Ampere|Ohm|Watt|Volt",
"Đơn vị đo công suất điện là gì?|B|Volt|Watt|Ampere|Ohm",
"Đơn vị đo điện trở là gì?|C|Volt|Watt|Ohm|Ampere",
"Thiết bị dùng để đo nhiệt độ là gì?|A|Nhiệt kế|Áp kế|Ampe kế|Vôn kế",
"Thiết bị đo áp suất thường gọi là gì?|D|Nhiệt kế|Ampe kế|Vôn kế|Áp kế",
"Thiết bị đo dòng điện là gì?|B|Vôn kế|Ampe kế|Nhiệt kế|Áp kế",
"Thiết bị đo điện áp là gì?|C|Ampe kế|Ôm kế|Vôn kế|Công tơ",
"Kim loại nào ở trạng thái lỏng ở nhiệt độ phòng?|A|Thủy ngân|Sắt|Đồng|Nhôm",
"Khí nào chiếm tỷ lệ lớn nhất trong khí quyển Trái Đất?|D|Oxy|CO2|Argon|Nitơ",
"Khí nào cần thiết cho quá trình hô hấp của người?|B|Nitơ|Oxy|CO2|Heli",
"Cây xanh hấp thụ khí nào trong quang hợp?|C|Oxy|Nitơ|CO2|Heli",
"Sản phẩm chính của quang hợp gồm gì?|A|Đường và oxy|Muối và nước|Protein và CO2|Nitơ và đường",
"DNA viết tắt của cụm từ nào?|D|Dynamic Nuclear Acid|Digital Nucleic Acid|Double Nitrogen Acid|Deoxyribonucleic Acid",
"RNA khác DNA chủ yếu ở điểm nào?|B|Không chứa nguyên tố nào|Có cấu trúc và thành phần đường khác|Không có nucleotide|Không liên quan di truyền",
"Đơn vị đo khối lượng trong hệ SI là gì?|C|Gram|Tấn|Kilogram|Pound",
"Đơn vị đo thời gian cơ bản trong SI là gì?|A|Giây|Phút|Giờ|Ngày",
"Đơn vị đo nhiệt độ SI là gì?|D|Celsius|Fahrenheit|Réaumur|Kelvin",
"Gia tốc trọng trường gần mặt đất xấp xỉ bao nhiêu?|B|9,8 m/s²|98 m/s²|0,98 m/s²|19,6 m/s²",
"Âm thanh có tần số cao thường được cảm nhận như thế nào?|C|Trầm hơn|Không nghe được|Cao hơn|Chậm hơn",
"Ánh sáng trắng qua lăng kính có thể tách thành gì?|A|Quang phổ màu|Âm thanh|Từ trường|Điện trường",
"Hiện tượng Trái Đất nằm giữa Mặt Trời và Mặt Trăng gọi là gì?|D|Nhật thực|Sao băng|Thủy triều|Nguyệt thực",
"Hiện tượng Mặt Trăng nằm giữa Trái Đất và Mặt Trời gọi là gì?|B|Nguyệt thực|Nhật thực|Xuân phân|Đông chí",
"Trái Đất mất khoảng bao lâu để quay quanh Mặt Trời?|C|24 giờ|30 ngày|365,25 ngày|12 giờ",
"Trái Đất mất khoảng bao lâu để tự quay một vòng?|A|24 giờ|12 giờ|48 giờ|365 ngày",
"Mặt Trăng mất khoảng bao lâu để quay quanh Trái Đất?|D|1 ngày|7 ngày|365 ngày|27,3 ngày",
"Hành tinh lớn nhất Hệ Mặt Trời là gì?|B|Sao Thổ|Sao Mộc|Sao Hải Vương|Trái Đất",
"Hành tinh nổi tiếng với hệ vành đai lớn là gì?|C|Sao Hỏa|Sao Kim|Sao Thổ|Sao Thủy",
"Hành tinh xa Mặt Trời nhất trong 8 hành tinh là gì?|A|Sao Hải Vương|Sao Thiên Vương|Sao Thổ|Sao Mộc",

/* ===================== 151 - 200 ===================== */

"Nhà bác học Newton nổi tiếng với định luật nào?|D|Định luật di truyền|Định luật Boyle|Định luật Ohm|Các định luật chuyển động",
"Einstein nổi tiếng với thuyết nào?|B|Thuyết tiến hóa|Thuyết tương đối|Thuyết tế bào|Thuyết địa tâm",
"Định luật Ohm liên hệ những đại lượng nào?|C|Khối lượng và nhiệt độ|Áp suất và thể tích|Điện áp, dòng điện và điện trở|Thời gian và vận tốc",
"Charles Darwin nổi tiếng với lý thuyết nào?|A|Tiến hóa|Tương đối|Lượng tử|Địa tâm",
"Alexander Fleming phát hiện ra chất gì?|D|Insulin|Aspirin|Vitamin C|Penicillin",
"Louis Pasteur nổi tiếng với lĩnh vực nào?|B|Thiên văn|Vi sinh học|Địa chất|Toán học",
"Marie Curie nổi tiếng với nghiên cứu về gì?|C|Động vật học|Thiên văn học|Phóng xạ|Địa lý",
"Thomas Edison thường được biết đến với phát minh nào?|A|Bóng đèn điện thực dụng|Điện thoại thông minh|Máy bay|Internet",
"Anh em Wright nổi tiếng với lĩnh vực nào?|D|Ô tô|Tàu ngầm|Radio|Hàng không",
"Tim Berners-Lee được biết đến là người sáng tạo gì?|B|Linux|World Wide Web|Windows|Bluetooth",
"Linux được phát triển ban đầu bởi ai?|C|Bill Gates|Steve Jobs|Linus Torvalds|Mark Zuckerberg",
"Microsoft được thành lập bởi ai và ai?|A|Bill Gates và Paul Allen|Steve Jobs và Steve Wozniak|Larry Page và Sergey Brin|Larry Ellison và Bob Miner",
"Google được thành lập bởi hai nhà sáng lập nào?|D|Bill Gates và Paul Allen|Steve Jobs và Tim Cook|Elon Musk và Peter Thiel|Larry Page và Sergey Brin",
"Facebook được sáng lập bởi ai?|B|Jeff Bezos|Mark Zuckerberg|Bill Gates|Larry Page",
"Apple được đồng sáng lập bởi ai?|C|Mark Zuckerberg|Bill Gates|Steve Jobs và Steve Wozniak|Elon Musk",
"Amazon do ai sáng lập?|A|Jeff Bezos|Elon Musk|Bill Gates|Larry Page",
"Tesla nổi tiếng nhất trong lĩnh vực nào?|D|Hàng không|Đường sắt|Nông nghiệp|Xe điện",
"Bluetooth chủ yếu dùng để làm gì?|B|Sạc pin|Kết nối không dây tầm ngắn|Tăng tốc CPU|Lưu trữ đám mây",
"Wi-Fi chủ yếu dùng để làm gì?|C|Đo nhiệt độ|Sạc điện thoại|Kết nối mạng không dây|Tăng dung lượng RAM",
"CPU là viết tắt của gì?|A|Central Processing Unit|Computer Personal Unit|Central Program Utility|Core Processing User",
"RAM có vai trò gì?|D|Lưu trữ vĩnh viễn|Phát Wi-Fi|Tạo điện|Lưu dữ liệu tạm thời",
"SSD thường có ưu điểm gì so với HDD?|B|Không cần điện|Tốc độ truy xuất nhanh hơn|Luôn rẻ hơn|Dung lượng luôn lớn hơn",
"HTTP là giao thức dùng chủ yếu cho gì?|C|Âm thanh|Bluetooth|Truyền tải nội dung web|In ấn",
"URL là gì?|A|Địa chỉ tài nguyên trên Internet|Tên bộ xử lý|Mật khẩu|Hệ điều hành",
"AI là viết tắt của gì?|D|Automatic Internet|Advanced Interface|Analog Intelligence|Artificial Intelligence",
"ChatGPT được phát triển bởi tổ chức nào?|B|Google|OpenAI|Microsoft|Meta",
"Hệ điều hành Android ban đầu dựa trên nhân nào?|C|Windows|iOS|Linux|DOS",
"iOS là hệ điều hành của công ty nào?|A|Apple|Google|Samsung|Microsoft",
"Windows là sản phẩm của công ty nào?|D|Apple|Google|Meta|Microsoft",
"Excel là phần mềm thuộc bộ ứng dụng nào?|B|Adobe|Microsoft Office|Google Maps|Windows Media",
"PowerPoint chủ yếu dùng để làm gì?|C|Chỉnh sửa âm thanh|Lập trình|Tạo bài thuyết trình|Quản lý ổ cứng",
"Photoshop là phần mềm nổi tiếng về lĩnh vực nào?|A|Chỉnh sửa hình ảnh|Lập trình|Soạn nhạc|Quản lý cơ sở dữ liệu",
"Google Maps dùng chủ yếu để làm gì?|D|Chơi game|Soạn văn bản|Chỉnh ảnh|Bản đồ và chỉ đường",
"Email là gì?|B|Dịch vụ gửi thư điện tử|Phần cứng|Hệ điều hành|Ngôn ngữ lập trình",
"USB là viết tắt của gì?|C|Universal System Bus|User Storage Board|Universal Serial Bus|Unified Software Base",
"PDF là viết tắt của gì?|A|Portable Document Format|Public Data File|Personal Document Folder|Program Data Format",
"HTML được dùng chủ yếu để làm gì?|D|Chỉnh âm thanh|Tạo cơ sở dữ liệu|Nén video|Cấu trúc trang web",
"CSS dùng chủ yếu để làm gì?|B|Xử lý cơ sở dữ liệu|Định dạng giao diện web|Tạo hệ điều hành|Mã hóa phần cứng",
"JavaScript thường được dùng ở đâu?|C|Chỉ trong Excel|Chỉ trong Photoshop|Phát triển web và nhiều ứng dụng|Chỉ trong BIOS",
"Python là gì?|A|Ngôn ngữ lập trình|Hệ điều hành|Trình duyệt|Phần cứng",
"Git dùng chủ yếu để làm gì?|D|Chơi game|Chỉnh ảnh|Đo nhiệt độ|Quản lý phiên bản mã nguồn",
"GitHub là nền tảng phổ biến để làm gì?|B|Nghe nhạc|Lưu trữ và cộng tác mã nguồn|Xem thời tiết|Mua vé máy bay",
"API là viết tắt của gì?|C|Application Program Internet|Advanced Programming Interface|Application Programming Interface|Automatic Program Input",
"Database là gì?|A|Cơ sở dữ liệu|Trình duyệt|Card đồ họa|Bộ nhớ cache",
"SQL dùng chủ yếu để làm gì?|D|Chỉnh ảnh|Tạo video|Điều khiển màn hình|Truy vấn và quản lý cơ sở dữ liệu",
"JSON là định dạng thường dùng để làm gì?|B|Nén ảnh|Trao đổi dữ liệu|Chỉnh âm thanh|Tạo phần cứng",
"Node.js cho phép chạy JavaScript ở đâu?|C|Chỉ trên iPhone|Chỉ trên trình duyệt|Phía máy chủ|Chỉ trên TV",
"NPM là gì trong hệ sinh thái Node.js?|A|Trình quản lý package|Hệ điều hành|Trình biên dịch C|Cơ sở dữ liệu",
"RAM khác ROM ở điểm nào?|D|ROM luôn nhanh hơn|RAM không lưu dữ liệu tạm thời|ROM không có dữ liệu|RAM thường là bộ nhớ dễ mất dữ liệu",

/* ===================== 201 - 250 ===================== */

"SEA Games được tổ chức ở khu vực nào?|B|Đông Á|Đông Nam Á|Nam Á|Tây Á",
"World Cup bóng đá nam do tổ chức nào quản lý?|C|IOC|UEFA|FIFA|AFC",
"FIFA là viết tắt của gì?|A|Liên đoàn Bóng đá Quốc tế|Liên đoàn Bóng rổ Quốc tế|Liên đoàn Điền kinh Quốc tế|Ủy ban Olympic",
"Một đội bóng đá có bao nhiêu cầu thủ trên sân khi thi đấu bình thường?|D|9|10|12|11",
"Một trận bóng đá thông thường có bao nhiêu hiệp chính?|B|1|2|3|4",
"Trong bóng đá, thủ môn được phép dùng tay chủ yếu ở đâu?|C|Ngoài sân|Giữa sân|Trong khu vực phạt đền của đội mình|Bất cứ đâu",
"Thẻ đỏ trong bóng đá thường có ý nghĩa gì?|A|Cầu thủ bị truất quyền thi đấu|Cảnh cáo nhẹ|Thay người|Phạt góc",
"Thẻ vàng thường mang ý nghĩa gì?|D|Bàn thắng|Thay người|Kết thúc trận|Cảnh cáo",
"Grand Slam là thuật ngữ nổi tiếng trong môn thể thao nào?|B|Bóng đá|Quần vợt|Bóng chuyền|Bơi",
"NBA là giải đấu nổi tiếng của môn nào?|C|Bóng đá|Bóng chày|Bóng rổ|Quần vợt",
"Olympic hiện đại đầu tiên được tổ chức ở đâu?|A|Athens|Paris|London|Rome",
"Thế vận hội Olympic có biểu tượng mấy vòng tròn?|D|4|6|7|5",
"Marathon có cự ly chính thức khoảng bao nhiêu km?|B|40 km|42,195 km|45 km|50 km",
"Trong cờ vua, quân nào có thể đi theo đường chéo?|C|Xe|Mã|Tượng|Vua",
"Quân cờ vua mạnh nhất thường được coi là quân nào?|A|Hậu|Xe|Tượng|Mã",
"Quân vua trong cờ vua mỗi lượt đi tối đa bao nhiêu ô?|D|2|3|4|1",
"Bàn cờ vua có bao nhiêu ô?|B|64|72|81|100",
"Trong bóng chuyền, mỗi đội thường có bao nhiêu người trên sân?|C|5|7|6|8",
"Trong bóng rổ, một cú ném phạt thành công được bao nhiêu điểm?|A|1|2|3|4",
"Trong bóng rổ, cú ném ngoài vạch ba điểm được bao nhiêu điểm?|D|1|2|3|4",
"Tour de France là giải đấu của môn nào?|B|Điền kinh|Đua xe đạp|Bơi|Đua thuyền",
"Wimbledon là giải đấu quần vợt nổi tiếng của quốc gia nào?|C|Pháp|Mỹ|Anh|Úc",
"Roland-Garros còn được gọi là giải gì?|A|Pháp mở rộng|Mỹ mở rộng|Úc mở rộng|Wimbledon",
"Usain Bolt nổi tiếng trong môn nào?|D|Bơi|Bóng đá|Quần vợt|Điền kinh",
"Michael Phelps nổi tiếng trong môn nào?|B|Điền kinh|Bơi lội|Bóng rổ|Đua xe",
"Pelé là huyền thoại bóng đá của quốc gia nào?|C|Argentina|Tây Ban Nha|Brazil|Pháp",
"Lionel Messi sinh ra ở quốc gia nào?|A|Argentina|Brazil|Tây Ban Nha|Uruguay",
"Ronaldo Cristiano mang quốc tịch nào?|D|Brazil|Argentina|Tây Ban Nha|Bồ Đào Nha",
"Áo vàng là biểu tượng nổi tiếng của giải đua nào?|B|Giro d'Italia|Tour de France|Vuelta|MotoGP",
"F1 là giải đua của loại phương tiện nào?|C|Xe đạp|Xe máy|Ô tô|Tàu",
"Trong tennis, thuật ngữ 'love' thường chỉ điểm số nào?|A|0|15|30|40",
"Trong tennis, một set nam Grand Slam thường cần thắng bao nhiêu game tối thiểu nếu không có tie-break đặc biệt?|D|4|5|7|6",
"Trong bóng đá, penalty được thực hiện cách khung thành khoảng bao nhiêu mét?|B|9|11|12|10",
"VAR trong bóng đá dùng để làm gì?|C|Tăng tốc trận đấu|Đo thể lực|Hỗ trợ trọng tài bằng video|Thay cầu thủ",
"AFC là liên đoàn bóng đá của khu vực nào?|A|Châu Á|Châu Âu|Châu Phi|Nam Mỹ",
"UEFA quản lý bóng đá khu vực nào?|D|Châu Á|Châu Phi|Nam Mỹ|Châu Âu",
"World Cup 2022 được tổ chức ở đâu?|B|Nga|Qatar|Brazil|Pháp",
"World Cup 2018 được tổ chức ở đâu?|C|Đức|Brazil|Nga|Anh",
"World Cup 2014 được tổ chức ở đâu?|A|Brazil|Đức|Nga|Nam Phi",
"World Cup 2010 được tổ chức ở đâu?|D|Brazil|Đức|Argentina|Nam Phi",
"Đội tuyển nào vô địch World Cup 2022?|B|Pháp|Argentina|Brazil|Đức",
"Đội tuyển nào vô địch World Cup 2018?|C|Argentina|Brazil|Pháp|Đức",
"Đội tuyển nào vô địch World Cup 2014?|A|Đức|Argentina|Brazil|Hà Lan",
"Đội tuyển nào vô địch World Cup 2010?|D|Brazil|Đức|Argentina|Tây Ban Nha",
"Trong bóng đá, hat-trick nghĩa là gì?|B|Ba kiến tạo|Một cầu thủ ghi ba bàn trong một trận|Ba thẻ vàng|Ba lần thay người",
"Trong bóng đá, assist nghĩa là gì?|C|Phạm lỗi|Cản phá|Kiến tạo|Ném biên",
"Trong bóng đá, offside tiếng Việt là gì?|A|Việt vị|Phạt góc|Ném biên|Đá phạt",
"Trong cờ vua, thế chiếu hết gọi là gì?|D|Check|Draw|Stalemate|Checkmate",
"Trong cờ vua, nhập thành liên quan đến vua và quân nào?|B|Hậu|Xe|Tượng|Mã",

/* ===================== 251 - 300 ===================== */

"Tác phẩm 'Lão Hạc' của nhà văn nào?|C|Nguyễn Du|Ngô Tất Tố|Nam Cao|Kim Lân",
"Tác phẩm 'Tắt đèn' của ai?|A|Ngô Tất Tố|Nam Cao|Kim Lân|Nguyễn Tuân",
"Nhân vật Chí Phèo thuộc tác phẩm nào?|D|Tắt đèn|Vợ nhặt|Lão Hạc|Chí Phèo",
"Tác phẩm 'Vợ nhặt' của ai?|B|Nam Cao|Kim Lân|Ngô Tất Tố|Nguyễn Tuân",
'Tác phẩm "Rừng xà nu" của ai?|C|Nguyễn Minh Châu|Tô Hoài|Nguyễn Trung Thành|Nam Cao',
"Tác giả 'Dế Mèn phiêu lưu ký' là ai?|A|Tô Hoài|Nguyễn Nhật Ánh|Nam Cao|Kim Lân",
"Tác phẩm 'Số đỏ' của ai?|D|Nam Cao|Nguyễn Tuân|Ngô Tất Tố|Vũ Trọng Phụng",
"'Vang bóng một thời' là tác phẩm của ai?|B|Nam Cao|Nguyễn Tuân|Tô Hoài|Xuân Diệu",
"Xuân Diệu nổi tiếng với thể loại nào?|C|Truyện trinh thám|Kịch|Thơ|Tiểu thuyết lịch sử",
"Huy Cận là nhà thơ thuộc phong trào nào?|A|Thơ mới|Thơ kháng chiến chống Pháp בלבד|Thơ cung đình|Thơ Đường",
"Tố Hữu nổi tiếng với dòng thơ nào?|D|Thơ tình|Thơ trinh thám|Thơ thiếu nhi|Thơ cách mạng",
"Nguyễn Trãi là danh nhân thời nào?|B|Nhà Trần|Nhà Lê sơ|Nhà Nguyễn|Nhà Tây Sơn",
"Nguyễn Du sống chủ yếu vào thời kỳ nào?|C|Nhà Lý|Nhà Trần|Cuối Lê - đầu Nguyễn|Nhà Hồ",
"Truyện Kiều có bao nhiêu câu thơ lục bát?|A|3254|3000|3500|4000",
"Thể thơ lục bát có đặc điểm gì?|D|Một câu 5 chữ|Hai câu 7 chữ|Một câu 8 chữ|Một câu 6 chữ đi với một câu 8 chữ",
"Ca dao Việt Nam thường được truyền bằng hình thức nào?|B|Truyền miệng|Chỉ in sách|Chỉ khắc đá|Chỉ ghi âm",
"Hoàng Lê nhất thống chí viết về sự kiện lịch sử nào nổi bật?|C|Khởi nghĩa Lam Sơn|Chiến thắng Điện Biên|Quang Trung đại phá quân Thanh|Cách mạng tháng Tám",
"Vua Quang Trung tên thật là gì?|A|Nguyễn Huệ|Nguyễn Ánh|Nguyễn Trãi|Nguyễn Du",
"Nhà Tây Sơn gắn với ba anh em nào?|D|Nguyễn Du, Nguyễn Trãi, Nguyễn Huệ|Nguyễn Ánh, Nguyễn Lữ, Nguyễn Du|Nguyễn Trãi, Nguyễn Nhạc, Nguyễn Ánh|Nguyễn Nhạc, Nguyễn Huệ, Nguyễn Lữ",
"Trận Ngọc Hồi - Đống Đa gắn với chiến thắng của ai?|B|Lê Lợi|Quang Trung|Trần Hưng Đạo|Ngô Quyền",
"Trần Hưng Đạo nổi tiếng với những chiến thắng chống quân nào?|C|Mông Cổ và Nguyên-Mông|Pháp|Minh|Thanh",
"Chiến thắng Bạch Đằng năm 938 gắn với ai?|A|Ngô Quyền|Lê Lợi|Trần Hưng Đạo|Quang Trung",
"Lê Lợi lãnh đạo cuộc khởi nghĩa nào?|D|Tây Sơn|Yên Thế|Hai Bà Trưng|Lam Sơn",
"Hai Bà Trưng khởi nghĩa chống lại chính quyền nào?|B|Nhà Minh|Đông Hán|Nhà Thanh|Nhà Tống",
"Nhà Lý dời đô về Thăng Long vào năm nào?|C|938|1000|1010|1225",
"Thăng Long hiện nay là thành phố nào?|A|Hà Nội|Huế|Ninh Bình|Hải Phòng",
"Cố đô Huế gắn với triều đại nào?|D|Nhà Lý|Nhà Trần|Nhà Tây Sơn|Nhà Nguyễn",
"Vị vua đầu tiên của triều Nguyễn là ai?|B|Quang Trung|Gia Long|Minh Mạng|Tự Đức",
"Vua Gia Long có tên thật là gì?|C|Nguyễn Huệ|Nguyễn Trãi|Nguyễn Ánh|Nguyễn Du",
"Việt Nam chính thức trở thành thành viên ASEAN năm nào?|A|1995|1985|2000|1990",
"ASEAN được thành lập năm nào?|D|1960|1970|1980|1967",
"Trụ sở ASEAN đặt tại thành phố nào?|B|Bangkok|Jakarta|Singapore|Manila",
"Liên Hợp Quốc được thành lập năm nào?|C|1939|1941|1945|1950",
"Trụ sở chính Liên Hợp Quốc đặt tại đâu?|A|New York|Washington D.C.|Geneva|Paris",
"UNESCO là tổ chức chuyên môn của Liên Hợp Quốc về lĩnh vực nào?|D|Quốc phòng|Tài chính|Năng lượng|Giáo dục, khoa học và văn hóa",
"WHO là tổ chức nào?|B|Tổ chức Thương mại Thế giới|Tổ chức Y tế Thế giới|Tổ chức Lao động|Tổ chức Du lịch",
"WTO liên quan chủ yếu đến lĩnh vực nào?|C|Y tế|Giáo dục|Thương mại quốc tế|Thể thao",
"IMF là tổ chức tài chính quốc tế nào?|A|Quỹ Tiền tệ Quốc tế|Ngân hàng Thế giới|Ngân hàng Trung ương châu Âu|ADB",
"World Bank thường được gọi là gì?|D|Quỹ Tiền tệ|Tổ chức Thương mại|Ngân hàng Trung ương|Ngân hàng Thế giới",
"Đồng tiền chung của nhiều nước EU là gì?|B|Dollar|Euro|Pound|Franc",
"Đồng tiền Nhật Bản là gì?|C|Won|Yuan|Yên|Rupee",
"Đồng tiền Hàn Quốc là gì?|A|Won|Yên|Yuan|Ringgit",
"Đồng tiền Trung Quốc là gì?|D|Yên|Won|Rupee|Nhân dân tệ",
"Đồng tiền Anh là gì?|B|Euro|Pound sterling|Dollar|Franc",
"Đồng tiền Mỹ là gì?|C|Euro|Pound|Dollar|Yên",
"Đồng tiền Thái Lan là gì?|A|Baht|Won|Rupee|Ringgit",
"Đồng tiền Malaysia là gì?|D|Baht|Dollar|Rupiah|Ringgit",
"Đồng tiền Indonesia là gì?|B|Peso|Rupiah|Baht|Won",
"Đồng tiền Philippines là gì?|C|Ringgit|Baht|Peso|Rupiah",

/* ===================== 301 - 350 ===================== */

"Sa mạc Sahara nằm ở châu lục nào?|A|Châu Phi|Châu Á|Châu Âu|Châu Mỹ",
"Sa mạc lớn nhất thế giới nếu tính cả sa mạc lạnh là gì?|D|Sahara|Gobi|Arabia|Nam Cực",
"Sa mạc Gobi nằm chủ yếu ở quốc gia nào?|B|Ấn Độ và Pakistan|Mông Cổ và Trung Quốc|Iran và Iraq|Nga và Kazakhstan",
"Dãy Himalaya nằm ở châu lục nào?|C|Châu Âu|Châu Phi|Châu Á|Châu Mỹ",
"Sông Nile chảy qua quốc gia nào nổi tiếng nhất?|A|Ai Cập|Brazil|Ấn Độ|Australia",
"Sông Amazon nằm chủ yếu ở quốc gia nào?|D|Argentina|Chile|Peru|Brazil",
"Sông Danube chảy qua nhiều quốc gia thuộc châu nào?|B|Châu Á|Châu Âu|Châu Phi|Châu Mỹ",
"Hồ nước ngọt lớn nhất thế giới theo diện tích là hồ nào?|C|Baikal|Victoria|Superior|Tanganyika",
"Hồ Baikal nằm ở quốc gia nào?|A|Nga|Canada|Mỹ|Mông Cổ",
"Hồ Victoria nằm ở châu nào?|D|Châu Á|Châu Âu|Châu Mỹ|Châu Phi",
"Đảo lớn nhất thế giới là gì?|B|Borneo|Greenland|New Guinea|Madagascar",
"Greenland thuộc khu vực địa lý nào?|C|Địa Trung Hải|Đông Nam Á|Bắc Đại Tây Dương/Bắc Cực|Nam Thái Bình Dương",
"Nam Cực là lục địa như thế nào?|A|Lạnh nhất|Nóng nhất|Khô nhất theo lượng mưa nhưng không lạnh|Nhỏ nhất",
"Đường xích đạo chia Trái Đất thành gì?|D|Đông và Tây|Biển và đất|Bắc Cực và Nam Cực|Bắc bán cầu và Nam bán cầu",
"Kinh tuyến gốc đi qua địa điểm nào?|B|Paris|Greenwich|Tokyo|Rome",
"Vĩ tuyến 0 độ là gì?|C|Chí tuyến Bắc|Kinh tuyến gốc|Xích đạo|Chí tuyến Nam",
"Kinh tuyến 0 độ còn gọi là gì?|A|Kinh tuyến Greenwich|Xích đạo|Kinh tuyến 180|Chí tuyến",
"Việt Nam nằm chủ yếu trong múi giờ nào?|D|UTC+5|UTC+6|UTC+8|UTC+7",
"Nhật Bản thường được gọi là đất nước gì?|B|Mặt Trời lặn|Mặt Trời mọc|Gió mùa|Núi lửa",
"Indonesia có nhiều đảo và nằm chủ yếu ở khu vực nào?|C|Đông Bắc Á|Nam Á|Đông Nam Á|Tây Âu",
"Philippines là quốc gia có đặc điểm địa lý gì?|A|Quốc đảo|Quốc gia không giáp biển|Sa mạc|Nội lục",
"Nepal nổi tiếng vì có đỉnh núi nào?|D|Kilimanjaro|Fansipan|K2|Everest",
"Kênh đào Suez nối hai vùng biển nào?|B|Thái Bình Dương và Đại Tây Dương|Địa Trung Hải và Biển Đỏ|Biển Đen và Caspi|Arabia và Baltic",
"Kênh đào Panama nối hai đại dương nào?|C|Ấn Độ Dương và Thái Bình Dương|Bắc Băng Dương và Đại Tây Dương|Đại Tây Dương và Thái Bình Dương|Nam Đại Dương và Ấn Độ Dương",
"Biển Địa Trung Hải nằm giữa những khu vực nào?|A|Châu Âu, châu Phi và châu Á|Châu Mỹ và châu Âu|Châu Á và châu Úc|Châu Phi và châu Mỹ",
"Biển Đông nằm ở phía nào của Việt Nam?|D|Tây|Bắc|Nam|Đông",
"Vịnh Hạ Long thuộc tỉnh/thành nào?|B|Hải Phòng|Quảng Ninh|Thanh Hóa|Nghệ An",
"Phố cổ Hội An thuộc tỉnh nào?|C|Quảng Bình|Quảng Ngãi|Quảng Nam|Bình Định",
"Phong Nha - Kẻ Bàng thuộc tỉnh nào?|A|Quảng Bình|Quảng Trị|Hà Tĩnh|Nghệ An",
"Đỉnh Fansipan thuộc dãy núi nào?|D|Trường Sơn|Hoàng Liên Sơn|Tam Đảo|Ba Vì",
"Đồng bằng sông Hồng nằm chủ yếu ở miền nào?|B|Nam Việt Nam|Bắc Việt Nam|Tây Nguyên|Nam Trung Bộ",
"Tây Nguyên nổi tiếng với loại cây công nghiệp nào?|C|Lúa nước|Dừa|Cà phê|Táo",
"Đồng bằng sông Cửu Long nổi tiếng với ngành nào?|A|Trồng lúa và cây ăn quả|Khai thác dầu khí trên núi|Trồng chè|Chăn nuôi tuần lộc",
"Đà Lạt thuộc tỉnh nào?|D|Đắk Lắk|Gia Lai|Kon Tum|Lâm Đồng",
"Nha Trang thuộc tỉnh nào?|B|Phú Yên|Khánh Hòa|Bình Định|Ninh Thuận",
"Vũng Tàu thuộc tỉnh nào?|C|Đồng Nai|Bình Dương|Bà Rịa - Vũng Tàu|Long An",
"Cần Thơ thuộc vùng nào?|A|Đồng bằng sông Cửu Long|Tây Nguyên|Đông Bắc|Tây Bắc",
"Hà Nội nằm bên sông nào?|D|Sông Mã|Sông Lam|Sông Đà|Sông Hồng",
"Sông Hương gắn với thành phố nào?|B|Đà Nẵng|Huế|Hà Nội|Hội An",
"Sông Hàn gắn với thành phố nào?|C|Huế|Hải Phòng|Đà Nẵng|Nha Trang",
"Sông Tiền và sông Hậu thuộc hệ thống sông nào?|A|Mekong|Hồng|Đồng Nai|Mã",
"Đỉnh núi cao nhất Việt Nam là gì?|D|Pù Luông|Tà Xùa|Bạch Mã|Fansipan",
"Vịnh nào nổi tiếng ở miền Bắc Việt Nam?|B|Vịnh Thái Lan|Vịnh Hạ Long|Vịnh Cam Ranh|Vịnh Vân Phong",
"Đảo Phú Quốc thuộc tỉnh nào?|C|Kiên Giang|Cà Mau|Kiên Giang|Bạc Liêu",
"Đảo Cát Bà thuộc thành phố nào?|A|Hải Phòng|Hạ Long|Huế|Đà Nẵng",
"Quần đảo Hoàng Sa thuộc vùng biển nào?|D|Vịnh Bắc Bộ|Vịnh Thái Lan|Biển Andaman|Biển Đông",
"Quần đảo Trường Sa thuộc vùng biển nào?|B|Biển Nhật Bản|Biển Đông|Biển Hoa Đông|Biển Đỏ",
"Đất nước nào không giáp biển ở Đông Nam Á?|C|Việt Nam|Thái Lan|Lào|Philippines",
"Lào có đặc điểm nào sau đây?|A|Không giáp biển|Có đường bờ biển dài|Là quốc đảo|Nằm ở Nam Á",

/* ===================== 351 - 400 ===================== */

"2^10 bằng bao nhiêu?|D|512|100|2048|1024",
"Căn bậc hai của 144 là bao nhiêu?|B|10|12|14|16",
"Số nguyên tố nhỏ nhất là số nào?|C|0|1|2|3",
"Số nguyên tố nào là số chẵn duy nhất?|A|2|4|6|8",
"Tổng ba góc trong một tam giác bằng bao nhiêu độ?|D|90|180|270|360",
"Hình vuông có bao nhiêu đường chéo?|B|1|2|3|4",
"Hình chữ nhật có hai đường chéo như thế nào?|C|Không bằng nhau|Vuông góc luôn|Bằng nhau|Song song",
"Số pi xấp xỉ bằng bao nhiêu?|A|3,14159|2,718|1,618|9,81",
"Số vàng trong toán học xấp xỉ bao nhiêu?|D|1,414|2,718|3,14159|1,618",
"Số e trong toán học xấp xỉ bao nhiêu?|B|1,618|2,718|3,14159|9,81",
"15% của 200 là bao nhiêu?|C|20|25|30|35",
"25% của 400 là bao nhiêu?|A|100|80|120|150",
"Nếu x + 5 = 12 thì x bằng bao nhiêu?|D|5|6|8|7",
"Nếu 3x = 21 thì x bằng bao nhiêu?|B|6|7|8|9",
"2x + 4 = 10 thì x bằng bao nhiêu?|C|2|4|3|5",
"Một góc vuông có số đo bao nhiêu?|A|90°|45°|180°|360°",
"Một góc bẹt có số đo bao nhiêu?|D|90°|270°|360°|180°",
"Một vòng tròn có bao nhiêu độ?|B|180|360|270|90",
"Diện tích hình chữ nhật được tính bằng gì?|C|Cạnh × cạnh|Chu vi × chiều cao|Dài × rộng|Đường kính × pi",
"Diện tích hình tròn có bán kính r là gì?|A|πr²|2πr|πd|r²/2",
"Chu vi đường tròn bán kính r là gì?|D|πr²|r²|πd²|2πr",
"Định lý Pythagore áp dụng cho loại tam giác nào?|B|Tam giác đều|Tam giác vuông|Tam giác cân bất kỳ|Tam giác tù",
"Trong tam giác vuông, cạnh đối diện góc vuông gọi là gì?|C|Cạnh góc vuông|Đường cao|Cạnh huyền|Trung tuyến",
"1 byte bằng bao nhiêu bit?|A|8|4|16|32",
"1 kilobyte theo cách tính nhị phân truyền thống bằng bao nhiêu byte?|D|100|512|2048|1024",
"Hệ nhị phân sử dụng những chữ số nào?|B|1 và 2|0 và 1|0 đến 9|A và B",
"Số nhị phân 10 tương ứng số thập phân nào?|C|1|3|2|4",
"Số nhị phân 101 tương ứng số thập phân nào?|A|5|4|6|7",
"Số thập phân 10 trong hệ nhị phân là gì?|D|100|101|111|1010",
"Trong đại số, biến thường được biểu diễn bằng gì?|B|Chữ cái|Hình tròn|Màu sắc|Âm thanh",
"Trung bình cộng của 10 và 20 là bao nhiêu?|C|10|20|15|30",
"Trung vị của 1, 2, 3, 4, 5 là bao nhiêu?|A|3|2|4|5",
"Mốt của dãy 1, 2, 2, 3, 4 là bao nhiêu?|D|1|3|4|2",
"Xác suất tung đồng xu công bằng ra mặt ngửa là bao nhiêu?|B|0|1/2|1/4|1",
"Xác suất gieo xúc xắc ra số 6 là bao nhiêu?|C|1/2|1/3|1/6|1/4",
"Một xúc xắc chuẩn có bao nhiêu mặt?|A|6|4|8|12",
"Tổng các số từ 1 đến 10 là bao nhiêu?|D|45|50|55|60",
"Giai thừa 5! bằng bao nhiêu?|B|60|120|100|240",
"0! bằng bao nhiêu?|C|0|2|1|10",
"Số Fibonacci đầu tiên thường được viết là gì?|A|0|2|10|1",
"Dãy Fibonacci bắt đầu 0,1,1,2,3 thì số tiếp theo là gì?|D|4|6|5|8",
"Nếu một vật tăng từ 100 lên 120 thì tăng bao nhiêu phần trăm?|B|10%|20%|25%|30%",
"Nếu giảm 20% từ 500 thì còn bao nhiêu?|C|300|350|400|450",
"Tỷ lệ 2:3 có tổng hai phần là bao nhiêu phần?|A|5|6|4|3",
"1/4 tương đương bao nhiêu phần trăm?|D|20%|40%|50%|25%",
"3/5 tương đương bao nhiêu phần trăm?|B|40%|60%|75%|80%",
"0,75 tương đương phân số nào?|C|1/2|2/3|3/4|4/5",
"0,2 tương đương phân số nào?|A|1/5|1/2|2/5|1/4",
"Nếu a = 3 và b = 4 thì a² + b² bằng bao nhiêu?|D|12|24|49|25",

/* ===================== 401 - 450 ===================== */

"Quốc gia nào có diện tích lớn nhất thế giới?|B|Canada|Nga|Trung Quốc|Mỹ",
"Quốc gia nào có dân số đông nhất thế giới hiện nay?|C|Mỹ|Indonesia|Ấn Độ|Brazil",
"Đỉnh Everest nằm trên biên giới Nepal và nước nào?|A|Trung Quốc|Ấn Độ|Bhutan|Pakistan",
"Thành phố Venice nổi tiếng với hệ thống gì?|D|Sa mạc|Núi lửa|Đường sắt trên cao|Kênh đào",
"Thành phố New York nằm ở quốc gia nào?|B|Canada|Mỹ|Anh|Úc",
"Thành phố Istanbul nằm ở quốc gia nào?|C|Hy Lạp|Ai Cập|Thổ Nhĩ Kỳ|Ý",
"Thành phố Dubai thuộc quốc gia nào?|A|Các Tiểu vương quốc Ả Rập Thống nhất|Qatar|Saudi Arabia|Oman",
"Thành phố Singapore vừa là thành phố vừa là gì?|D|Tỉnh|Bang|Lãnh thổ thuộc Malaysia|Quốc gia",
"Đảo Bali thuộc quốc gia nào?|B|Malaysia|Indonesia|Philippines|Thái Lan",
"Kyoto từng là thủ đô của quốc gia nào?|C|Trung Quốc|Hàn Quốc|Nhật Bản|Việt Nam",
"Berlin Wall sụp đổ vào năm nào?|A|1989|1975|1991|1968",
"Liên Xô tan rã năm nào?|D|1989|1990|1995|1991",
"Chiến tranh thế giới thứ hai kết thúc năm nào?|B|1944|1945|1946|1950",
"Chiến tranh thế giới thứ nhất kết thúc năm nào?|C|1917|1920|1918|1919",
"Cách mạng tháng Tám ở Việt Nam diễn ra năm nào?|A|1945|1946|1954|1930",
"Đảng Cộng sản Việt Nam thành lập năm nào?|D|1925|1945|1946|1930",
"Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập năm nào?|B|1946|1945|1954|1930",
"Tuyên ngôn Độc lập được đọc tại địa điểm nào?|C|Dinh Độc Lập|Huế|Quảng trường Ba Đình|Hồ Gươm",
"Hiệp định Paris về Việt Nam được ký năm nào?|A|1973|1975|1968|1954",
"Chiến dịch Hồ Chí Minh diễn ra năm nào?|D|1954|1968|1973|1975",
"Chiến thắng Điện Biên Phủ kết thúc vào ngày nào?|B|1/5/1954|7/5/1954|19/8/1954|2/9/1954",
"Ngày Thương binh - Liệt sĩ Việt Nam là ngày nào?|C|27/7|2/9|30/4|20/11",
"Ngày Nhà giáo Việt Nam là ngày nào?|A|20/11|20/10|8/3|22/12",
"Ngày Quốc tế Phụ nữ là ngày nào?|D|1/6|20/10|27/7|8/3",
"Ngày Quốc tế Lao động là ngày nào?|B|30/4|1/5|2/9|8/3",
"Ngày Quốc tế Thiếu nhi là ngày nào?|C|1/5|20/11|1/6|2/9",
"Ngày thành lập Quân đội Nhân dân Việt Nam là ngày nào?|A|22/12|27/7|19/8|2/9",
"Ngày Cách mạng tháng Tám thành công được kỷ niệm là ngày nào?|D|2/9|30/4|27/7|19/8",
"Ngày 2/9/1945 gắn với sự kiện nào?|B|Giải phóng miền Nam|Tuyên bố độc lập|Điện Biên Phủ|Thành lập ASEAN",
"Quốc hội Việt Nam khóa đầu tiên được bầu năm nào?|C|1945|1954|1946|1976",
"Thủ đô nước Việt Nam Dân chủ Cộng hòa là đâu?|A|Hà Nội|Huế|Sài Gòn|Hải Phòng",
"Thành phố Huế từng là kinh đô của triều đại nào?|D|Nhà Lý|Nhà Trần|Nhà Tây Sơn|Nhà Nguyễn",
"Văn Miếu - Quốc Tử Giám nằm ở đâu?|B|Huế|Hà Nội|Ninh Bình|Nam Định",
"Hoàng thành Thăng Long nằm ở đâu?|C|Huế|Hải Phòng|Hà Nội|Quảng Ninh",
"Thánh địa Mỹ Sơn thuộc tỉnh nào?|A|Quảng Nam|Quảng Bình|Quảng Ngãi|Bình Định",
"Nhà thờ Đức Bà nổi tiếng nằm ở thành phố nào?|D|Hà Nội|Huế|Đà Nẵng|TP. Hồ Chí Minh",
"Chợ Bến Thành nằm ở đâu?|B|Hà Nội|TP. Hồ Chí Minh|Đà Nẵng|Cần Thơ",
"Cầu Rồng nổi tiếng nằm ở thành phố nào?|C|Hải Phòng|Huế|Đà Nẵng|Nha Trang",
"Cầu Vàng nổi tiếng nằm ở đâu?|A|Bà Nà Hills|Hạ Long|Đà Lạt|Sapa",
"Sapa thuộc tỉnh nào?|D|Yên Bái|Lào Cai|Hà Giang|Lào Cai",
"Mộc Châu thuộc tỉnh nào?|B|Điện Biên|Sơn La|Lai Châu|Hòa Bình",
"Hà Giang nổi tiếng với cao nguyên nào?|C|Mộc Châu|Đồng Văn|Đà Lạt|Kon Tum",
"Đồng Văn thuộc tỉnh nào?|A|Hà Giang|Cao Bằng|Lào Cai|Yên Bái",
"Thác Bản Giốc nằm ở tỉnh nào?|D|Lạng Sơn|Hà Giang|Lào Cai|Cao Bằng",
"Hồ Ba Bể thuộc tỉnh nào?|B|Cao Bằng|Bắc Kạn|Thái Nguyên|Tuyên Quang",
"Vườn quốc gia Cúc Phương nằm chủ yếu ở tỉnh nào?|C|Hà Nam|Thanh Hóa|Ninh Bình|Nam Định",
"Tràng An nổi tiếng thuộc tỉnh nào?|A|Ninh Bình|Thanh Hóa|Hà Nam|Hòa Bình",
"Tam Cốc - Bích Động thuộc tỉnh nào?|D|Nam Định|Thanh Hóa|Hà Nam|Ninh Bình",
"Chùa Một Cột nằm ở đâu?|B|Huế|Hà Nội|Ninh Bình|Nam Định",
"Nhà tù Hỏa Lò nằm ở đâu?|C|Hải Phòng|Huế|Hà Nội|TP. Hồ Chí Minh",

/* ===================== 451 - 500 ===================== */

"Hiệp định Genève năm 1954 quy định tạm thời lấy vĩ tuyến nào làm giới tuyến quân sự?|A|17|16|18|19",
"Chiến dịch Điện Biên Phủ kéo dài khoảng bao nhiêu ngày?|D|30|45|60|56",
"Phong trào Đông Du gắn với nhà yêu nước nào?|B|Phan Châu Trinh|Phan Bội Châu|Huỳnh Thúc Kháng|Nguyễn Thái Học",
"Phong trào Duy Tân gắn nổi bật với ai?|C|Phan Bội Châu|Nguyễn Thái Học|Phan Châu Trinh|Trần Quý Cáp",
"Khởi nghĩa Yên Thế gắn với lãnh tụ nào?|A|Hoàng Hoa Thám|Phan Đình Phùng|Trương Định|Nguyễn Thiện Thuật",
"Khởi nghĩa Hương Khê gắn với ai?|D|Hoàng Hoa Thám|Phan Bội Châu|Trương Định|Phan Đình Phùng",
"Phong trào Cần Vương diễn ra cuối thế kỷ nào?|B|XVIII|XIX|XX|XVII",
"Nhà Nguyễn được thành lập năm nào?|C|1788|1802|1858|1820",
"Vị vua cuối cùng của triều Nguyễn là ai?|A|Bảo Đại|Khải Định|Duy Tân|Thành Thái",
"Việt Nam tuyên bố độc lập khỏi chế độ thuộc địa Pháp vào năm nào?|D|1940|1943|1954|1945",
"Thực dân Pháp nổ súng mở đầu cuộc xâm lược Việt Nam tại đâu năm 1858?|B|Hà Nội|Đà Nẵng|Huế|Sài Gòn",
"Hiệp ước nào năm 1884 xác lập chế độ bảo hộ của Pháp ở Việt Nam?|C|Giáp Tuất|Nhâm Tuất|Patenôtre|Hác-măng",
"Đông Dương thuộc Pháp gồm Việt Nam, Lào và quốc gia nào?|A|Campuchia|Thái Lan|Myanmar|Malaysia",
"Người lãnh đạo cuộc khởi nghĩa Lam Sơn là ai?|D|Nguyễn Trãi|Lê Thánh Tông|Trần Hưng Đạo|Lê Lợi",
"Nguyễn Trãi có vai trò nổi bật trong cuộc khởi nghĩa nào?|B|Tây Sơn|Lam Sơn|Yên Thế|Hương Khê",
"Đại Việt sử ký toàn thư thuộc loại tác phẩm nào?|C|Tiểu thuyết|Thơ|Sử học|Kịch",
"Đại Việt sử ký toàn thư được biên soạn dưới triều đại nào và hoàn thành cơ bản vào thời Lê?|A|Lê sơ|Nguyễn|Tây Sơn|Trần",
"Quốc Tử Giám được xem là trường đại học đầu tiên của Việt Nam ở đâu?|D|Huế|Ninh Bình|Thanh Hóa|Thăng Long",
"Văn Miếu được xây dựng dưới triều vua nào?|B|Lý Thái Tổ|Lý Thánh Tông|Trần Thái Tông|Lê Thánh Tông",
"Chùa Một Cột được xây dựng dưới triều đại nào?|C|Trần|Lê|Lý|Nguyễn",
"Nhà Trần nổi tiếng với bao nhiêu lần kháng chiến chống Nguyên-Mông thế kỷ XIII?|A|3|2|4|5",
"Trần Quốc Tuấn còn được biết đến với tên nào?|D|Trần Thủ Độ|Trần Cảnh|Trần Nhân Tông|Trần Hưng Đạo",
"Hịch tướng sĩ là tác phẩm của ai?|B|Nguyễn Trãi|Trần Hưng Đạo|Lê Lợi|Ngô Quyền",
"Bình Ngô đại cáo do ai viết?|C|Nguyễn Du|Lê Lợi|Nguyễn Trãi|Quang Trung",
"Bình Ngô đại cáo được viết sau chiến thắng nào?|A|Lam Sơn|Điện Biên Phủ|Bạch Đằng 938|Tây Sơn",
"Chiến thắng Bạch Đằng năm 1288 gắn với ai?|D|Ngô Quyền|Lê Lợi|Quang Trung|Trần Hưng Đạo",
"Chiến thắng Bạch Đằng năm 938 có ý nghĩa lớn nào?|B|Mở đầu nhà Nguyễn|Chấm dứt hơn 1000 năm Bắc thuộc|Thành lập nhà Trần|Giải phóng miền Nam",
"Ngô Quyền lên ngôi vua sau chiến thắng nào?|C|Chi Lăng|Đống Đa|Bạch Đằng|Điện Biên",
"Trận Chi Lăng nổi tiếng trong cuộc kháng chiến chống quân nào?|A|Minh|Nguyên-Mông|Thanh|Tống",
"Quang Trung đại phá quân Thanh vào mùa xuân năm nào?|D|1771|1789|1802|1789",
"Ngọc Hồi - Đống Đa diễn ra vào dịp Tết năm nào?|B|1788|1789|1790|1802",
"Vua Quang Trung lên ngôi năm nào?|C|1771|1789|1788|1802",
"Nhà Tây Sơn bắt đầu từ cuộc khởi nghĩa nào?|A|Tây Sơn|Lam Sơn|Yên Thế|Hương Khê",
"Đô thị Hội An phát triển mạnh trong thời kỳ nào?|D|Thời hiện đại|Thế kỷ XX|Thời thuộc Pháp|Thời các chúa Nguyễn",
"Phố cổ Hội An từng là thương cảng quốc tế quan trọng ở đâu?|B|Bắc Bộ|Trung Bộ|Nam Bộ|Tây Bắc",
"Văn hóa Đông Sơn nổi tiếng với sản phẩm nào?|C|Gốm Bát Tràng|Trống đồng|Lụa|Giấy",
"Trống đồng Đông Sơn thường có hình dáng gì?|A|Mặt tròn, thân trụ|Hình vuông|Hình tam giác|Hình cầu",
"Nhà nước Văn Lang gắn với các vua nào?|D|Nhà Nguyễn|Nhà Trần|Nhà Lý|Các vua Hùng",
"Ngày Giỗ Tổ Hùng Vương là ngày nào theo âm lịch?|B|Mùng 1 tháng 1|Mùng 10 tháng 3|15 tháng 8|23 tháng 12",
"Vua Hùng thứ 18 thường được xem là vị vua cuối cùng của thời kỳ nào?|C|Âu Lạc|Đại Việt|Hùng Vương|Đại Cồ Việt",
"An Dương Vương gắn với thành Cổ Loa ở đâu?|A|Đông Anh, Hà Nội|Huế|Ninh Bình|Thanh Hóa",
"Thành Cổ Loa có hình dạng đặc trưng gì?|D|Hình vuông|Hình chữ nhật|Hình tròn|Nhiều vòng xoắn",
"Triệu Đà lập nước Nam Việt vào khoảng thế kỷ nào trước Công nguyên?|B|I TCN|II TCN|III TCN|IV TCN",
"Âu Lạc được hình thành từ sự hợp nhất của Âu Việt và gì?|C|Văn Lang|Nam Việt|Lạc Việt|Champa",
"Vương quốc Champa tồn tại chủ yếu ở khu vực nào?|A|Miền Trung Việt Nam|Đồng bằng Bắc Bộ|Tây Bắc|Đồng bằng sông Cửu Long",
"Phù Nam là một nền văn minh cổ phát triển chủ yếu ở khu vực nào?|D|Bắc Bộ|Tây Bắc|Trung Bộ|Nam Bộ và hạ lưu Mekong",
"Angkor Wat thuộc quốc gia nào?|B|Thái Lan|Campuchia|Lào|Myanmar",
"Borobudur là quần thể Phật giáo nổi tiếng của quốc gia nào?|C|Thái Lan|Myanmar|Indonesia|Campuchia",
"Vạn Lý Trường Thành nằm ở quốc gia nào?|A|Trung Quốc|Nhật Bản|Mông Cổ|Hàn Quốc",
"Đáp án nào sau đây là quốc gia không thuộc ASEAN?|D|Việt Nam|Lào|Campuchia|Ấn Độ"
];

/* =========================================================
 * CHUYỂN DATA
 * ========================================================= */

const QUESTIONS = RAW_QUESTIONS.map(row => {

    const data = row.split("|");

    return {
        q: data[0],
        a: data[1],
        options: [
            data[2],
            data[3],
            data[4],
            data[5]
        ]
    };

});

/* =========================================================
 * KIỂM TRA DATA
 * ========================================================= */

if (QUESTIONS.length < 500) {
    console.warn(
        "[TRIEUPHU] Cảnh báo: chỉ có",
        QUESTIONS.length,
        "câu hỏi."
    );
}

/* =========================================================
 * UTIL
 * ========================================================= */

function formatMoney(number) {

    return Math.floor(
        Number(number) || 0
    )
    .toString()
    .replace(
        /\B(?=(\d{3})+(?!\d))/g,
        "."
    );
}

function normalize(text) {

    return String(text || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            ""
        );
}

/* =========================================================
 * MONEY
 * ========================================================= */

function getMoneyFile() {

    return path.join(
        __dirname,
        "../data/pets.json"
    );
}

function loadMoneyDB() {

    const file =
        getMoneyFile();

    fs.ensureDirSync(
        path.dirname(file)
    );

    try {

        if (!fs.existsSync(file)) {

            fs.writeJsonSync(
                file,
                {},
                {
                    spaces: 4
                }
            );

            return {};
        }

        return fs.readJsonSync(
            file
        );

    } catch {

        return {};
    }
}

function saveMoneyDB(db) {

    try {

        fs.writeJsonSync(
            getMoneyFile(),
            db,
            {
                spaces: 4
            }
        );

    } catch (error) {

        console.error(
            "[TRIEUPHU MONEY]",
            error
        );
    }
}

function addMoney(
    userID,
    amount
) {

    amount =
        Math.floor(
            Number(amount) || 0
        );

    if (amount <= 0) {
        return;
    }

    const db =
        loadMoneyDB();

    userID =
        String(userID);

    if (!db[userID]) {
        db[userID] = {};
    }

    db[userID].money =
        (
            Number(
                db[userID].money
            ) || 0
        ) + amount;

    saveMoneyDB(db);
}

/* =========================================================
 * NAME
 * ========================================================= */

async function getName(
    Users,
    userID
) {

    try {

        const data =
            await Users.getData(
                String(userID)
            );

        if (
            data &&
            data.name
        ) {

            return data.name;
        }

    } catch {}

    return "Người chơi";
}

/* =========================================================
 * SHUFFLE
 * ========================================================= */

function shuffle(array) {

    const arr =
        [...array];

    for (
        let i = arr.length - 1;
        i > 0;
        i--
    ) {

        const j =
            Math.floor(
                Math.random() *
                (i + 1)
            );

        [
            arr[i],
            arr[j]
        ] =
        [
            arr[j],
            arr[i]
        ];
    }

    return arr;
}

/* =========================================================
 * TẠO 15 CÂU
 * ========================================================= */

function createQuestions() {

    /*
     * Chọn 15 câu khác nhau.
     */

    const selected =
        shuffle(
            QUESTIONS
        ).slice(
            0,
            15
        );

    /*
     * Xáo đáp án nhưng phải
     * cập nhật đáp án đúng.
     */

    return selected.map(
        question => {

            const correctText =
                question.options[
                    LETTERS.indexOf(
                        question.a
                    )
                ];

            const options =
                shuffle(
                    question.options
                );

            const correctIndex =
                options.indexOf(
                    correctText
                );

            return {

                q:
                    question.q,

                a:
                    LETTERS[
                        correctIndex
                    ],

                options

            };

        }
    );
}

/* =========================================================
 * CONFIRM
 * ========================================================= */

function confirmationText(
    name
) {

    return (
`╭『 AI LÀ TRIỆU PHÚ 』
│ 👤 Người chơi: ${name}
│
│ 💰 Bạn có muốn tham gia không?
│
│ 🟢 Reply Dong y
│ 🔴 Reply TỪ BỎ
╰───────────╯`
    );
}

/* =========================================================
 * QUESTION
 * ========================================================= */

function questionText(
    game
) {

    const question =
        game.questions[
            game.index
        ];

    const prize =
        PRIZES[
            game.index
        ];

    return (
`╭『 AI LÀ TRIỆU PHÚ 』
│ 👤 Người chơi: ${game.name}
│
│ 💵 Câu ${game.index + 1} — ${formatMoney(prize)} VNĐ
│
│ ❓ ${question.q}
│
│ 🅰️ A. ${question.options[0]}
│ 🅱️ B. ${question.options[1]}
│ 🅲️ C. ${question.options[2]}
│ 🅳️ D. ${question.options[3]}
│
│ 🛟 QUYỀN TRỢ GIÚP
│ ① 50/50 ${game.help.fifty ? "🟢" : "❌"}
│ ② 👥 Hỏi ý kiến khán giả ${game.help.audience ? "🟢" : "❌"}
│ ③ ☎️ Gọi điện ${game.help.phone ? "🟢" : "❌"}
│
│ ⏱️ 60 giây
│
│ 💬 REPLY tin nhắn này
│    A / B / C / D
│
│ 🛟 Muốn trợ giúp:
│    Reply 1 / 2 / 3
│
│ 🛑 Reply STOP để dừng
╰───────────╯`
    );
}

/* =========================================================
 * 50/50
 * ========================================================= */

function use5050(
    game
) {

    const question =
        game.questions[
            game.index
        ];

    const wrong =
        LETTERS.filter(
            letter =>
                letter !==
                question.a
        );

    const remove =
        shuffle(
            wrong
        ).slice(
            0,
            2
        );

    return {
        remove,
        remaining:
            LETTERS.filter(
                letter =>
                    !remove.includes(
                        letter
                    )
            )
    };
}

/* =========================================================
 * KHÁN GIẢ
 * ========================================================= */

function audienceHelp(
    game
) {

    const question =
        game.questions[
            game.index
        ];

    const result = {
        A: 0,
        B: 0,
        C: 0,
        D: 0
    };

    let correct =
        Math.floor(
            55 +
            Math.random() * 26
        );

    result[
        question.a
    ] = correct;

    const wrong =
        LETTERS.filter(
            x =>
                x !==
                question.a
        );

    let remain =
        100 - correct;

    wrong.forEach(
        (letter, index) => {

            if (
                index ===
                wrong.length - 1
            ) {

                result[letter] =
                    remain;

            } else {

                const value =
                    Math.floor(
                        Math.random() *
                        (
                            remain + 1
                        )
                    );

                result[letter] =
                    value;

                remain -=
                    value;
            }
        }
    );

    return result;
}

/* =========================================================
 * FINISH
 * ========================================================= */

function finishGame({
    api,
    event,
    game,
    amount,
    reason
}) {

    clearTimeout(
        game.timer
    );

    amount =
        Math.floor(
            Number(amount) || 0
        );

    if (
        amount > 0
    ) {

        addMoney(
            game.userID,
            amount
        );
    }

    games.delete(
        game.key
    );

    return api.sendMessage(
`╭『 AI LÀ TRIỆU PHÚ 』
│ 👤 Người chơi: ${game.name}
│
│ ${reason}
│
│ 💰 Tiền mang về:
│    ${formatMoney(amount)} VNĐ
│
│ 🎉 Chúc mừng bạn!
╰───────────╯`,
        event.threadID
    );
}

/* =========================================================
 * GỬI CÂU HỎI
 * ========================================================= */

function sendQuestion(
    api,
    event,
    game
) {

    clearTimeout(
        game.timer
    );

    return api.sendMessage(
        questionText(game),
        game.threadID,
        (err, info) => {

            if (
                err ||
                !info ||
                !info.messageID
            ) {

                console.error(
                    "[TRIEUPHU] SEND QUESTION ERROR",
                    err
                );

                games.delete(
                    game.key
                );

                return;
            }

            game.questionMessageID =
                info.messageID;

            if (
                !Array.isArray(
                    global.client.handleReply
                )
            ) {

                global.client.handleReply =
                    [];
            }

            /*
             * Xóa handle cũ của cùng game.
             */

            global.client.handleReply =
                global.client.handleReply.filter(
                    item =>
                        !(
                            item &&
                            item.name ===
                                "trieuphu" &&
                            item.key ===
                                game.key
                        )
                );

            /*
             * Đăng ký handle mới.
             */

            global.client.handleReply.push({

                name:
                    "trieuphu",

                messageID:
                    info.messageID,

                author:
                    String(
                        game.userID
                    ),

                threadID:
                    String(
                        game.threadID
                    ),

                type:
                    "question",

                key:
                    game.key
            });

            console.log(
                "[TRIEUPHU] HANDLE QUESTION:",
                info.messageID
            );

            /*
             * 60 giây.
             */

            game.timer =
                setTimeout(
                    () => {

                        if (
                            !games.has(
                                game.key
                            )
                        ) {
                            return;
                        }

                        finishGame({
                            api,

                            event: {
                                threadID:
                                    game.threadID
                            },

                            game,

                            amount:
                                game.money,

                            reason:
                                "⏰ HẾT 60 GIÂY!\nBạn không kịp trả lời."
                        });

                    },
                    60 * 1000
                );
        }
    );
}

/* =========================================================
 * COMMAND
 * ========================================================= */

module.exports.run =
async function ({
    api,
    event,
    Users
}) {

    const key =
        `${event.threadID}_${event.senderID}`;

    if (
        games.has(key)
    ) {

        return api.sendMessage(
            "⚠️ Bạn đang có một ván AI LÀ TRIỆU PHÚ!",
            event.threadID
        );
    }

    const name =
        await getName(
            Users,
            event.senderID
        );

    const game = {

        key,

        userID:
            String(
                event.senderID
            ),

        threadID:
            String(
                event.threadID
            ),

        name,

        index:
            0,

        money:
            0,

        questions:
            createQuestions(),

        help: {

            fifty:
                true,

            audience:
                true,

            phone:
                true
        },

        confirmMessageID:
            null,

        questionMessageID:
            null,

        timer:
            null
    };

    games.set(
        key,
        game
    );

    if (
        !Array.isArray(
            global.client.handleReply
        )
    ) {

        global.client.handleReply =
            [];
    }

    api.sendMessage(
        confirmationText(name),
        event.threadID,
        (err, info) => {

            if (
                err ||
                !info
            ) {

                games.delete(
                    key
                );

                return;
            }

            game.confirmMessageID =
                info.messageID;

            global.client.handleReply.push({

                name:
                    "trieuphu",

                messageID:
                    info.messageID,

                author:
                    String(
                        event.senderID
                    ),

                threadID:
                    String(
                        event.threadID
                    ),

                type:
                    "confirm",

                key
            });

            console.log(
                "[TRIEUPHU] HANDLE CONFIRM:",
                info.messageID
            );
        }
    );
};

/* =========================================================
 * HANDLE REPLY
 * ========================================================= */

module.exports.handleReply =
async function ({
    api,
    event,
    handleReply
}) {

    if (
        !handleReply ||
        !handleReply.key
    ) {
        return;
    }

    const game =
        games.get(
            handleReply.key
        );

    if (!game) {
        return;
    }

    /*
     * Chỉ chủ game được trả lời.
     */

    if (
        String(
            event.senderID
        ) !==
        String(
            game.userID
        )
    ) {

        return {
            keepReply:
                true
        };
    }

    const answer =
        normalize(
            event.body
        );

    /* =====================================================
     * XÁC NHẬN
     * ===================================================== */

    if (
        handleReply.type ===
        "confirm"
    ) {

        if (
            answer === "dong y" ||
            answer === "tham gia" ||
            answer === "ok" ||
            answer === "yes"
        ) {

            try {

                if (
                    game.confirmMessageID
                ) {

                    api.unsendMessage(
                        game.confirmMessageID
                    );
                }

            } catch {}

            /*
             * Xóa handle xác nhận.
             */

            global.client.handleReply =
                global.client.handleReply.filter(
                    item =>
                        !(
                            item &&
                            item.key ===
                                game.key
                        )
                );

            return sendQuestion(
                api,
                event,
                game
            );
        }

        if (
            answer === "tu bo" ||
            answer === "bo" ||
            answer === "no"
        ) {

            games.delete(
                game.key
            );

            try {

                if (
                    game.confirmMessageID
                ) {

                    api.unsendMessage(
                        game.confirmMessageID
                    );
                }

            } catch {}

            return api.sendMessage(
                "❌ Bạn đã từ bỏ tham gia AI LÀ TRIỆU PHÚ.",
                event.threadID
            );
        }

        return {
            keepReply:
                true
        };
    }

    /* =====================================================
     * STOP
     * ===================================================== */

    if (
        answer === "stop" ||
        answer === "dung" ||
        answer === "dung lai"
    ) {

        return finishGame({

            api,

            event,

            game,

            amount:
                game.money,

            reason:
                "🛑 Bạn đã dừng cuộc chơi."
        });
    }

    /* =====================================================
     * TRỢ GIÚP
     * ===================================================== */

    if (
        ["1", "2", "3"]
            .includes(answer)
    ) {

        /*
         * 50/50
         */

        if (
            answer === "1"
        ) {

            if (
                !game.help.fifty
            ) {

                api.sendMessage(
                    "❌ Bạn đã sử dụng quyền 50/50.",
                    event.threadID
                );

                return {
                    keepReply:
                        true
                };
            }

            game.help.fifty =
                false;

            const result =
                use5050(game);

            api.sendMessage(
`🛟 QUYỀN 50/50
❌ Đã loại: ${result.remove.join(" và ")}
✅ Còn lại: ${result.remaining.join(" và ")}

💬 Hãy REPLY câu hỏi và chọn A / B / C / D.`,
                event.threadID
            );

            return {
                keepReply:
                    true
            };
        }

        /*
         * KHÁN GIẢ
         */

        if (
            answer === "2"
        ) {

            if (
                !game.help.audience
            ) {

                api.sendMessage(
                    "❌ Bạn đã sử dụng quyền hỏi ý kiến khán giả.",
                    event.threadID
                );

                return {
                    keepReply:
                        true
                };
            }

            game.help.audience =
                false;

            const result =
                audienceHelp(game);

            api.sendMessage(
`🛟 KẾT QUẢ KHÁN GIẢ
🅰️ A: ${result.A}%
🅱️ B: ${result.B}%
🅲️ C: ${result.C}%
🅳️ D: ${result.D}%

💬 Bạn vẫn đang ở câu ${game.index + 1}.
REPLY câu hỏi và chọn A / B / C / D.`,
                event.threadID
            );

            return {
                keepReply:
                    true
            };
        }

        /*
         * GỌI ĐIỆN
         */

        if (
            answer === "3"
        ) {

            if (
                !game.help.phone
            ) {

                api.sendMessage(
                    "❌ Bạn đã sử dụng quyền gọi điện.",
                    event.threadID
                );

                return {
                    keepReply:
                        true
                };
            }

            game.help.phone =
                false;

            const question =
                game.questions[
                    game.index
                ];

            api.sendMessage(
`🛟 GỌI ĐIỆN CHO NGƯỜI THÂN
☎️ Đang kết nối...

👤 Người thân:
"Tôi nghĩ đáp án đúng là ${question.a}."

⚠️ Đây chỉ là gợi ý.

💬 Hãy REPLY câu hỏi và chọn A / B / C / D.`,
                event.threadID
            );

            return {
                keepReply:
                    true
            };
        }
    }

    /* =====================================================
     * ĐÁP ÁN
     * ===================================================== */

    const choice =
        answer.toUpperCase();

    if (
        !LETTERS.includes(
            choice
        )
    ) {

        return {
            keepReply:
                true
        };
    }

    /*
     * Phải đúng loại question.
     */

    if (
        handleReply.type !==
        "question"
    ) {

        return {
            keepReply:
                true
        };
    }

    const question =
        game.questions[
            game.index
        ];

    clearTimeout(
        game.timer
    );

    /* =====================================================
     * ĐÚNG
     * ===================================================== */

    if (
        choice ===
        question.a
    ) {

        game.money =
            PRIZES[
                game.index
            ];

        /*
         * ĐÚNG -> THU HỒI
         */

        try {

            if (
                event.messageID
            ) {

                api.unsendMessage(
                    event.messageID
                );
            }

        } catch {}

        /*
         * Câu 15
         */

        if (
            game.index >=
            game.questions.length - 1
        ) {

            return finishGame({

                api,

                event,

                game,

                amount:
                    game.money,

                reason:
                    "🏆 BẠN ĐÃ CHINH PHỤC 15 CÂU HỎI!"
            });
        }

        game.index++;

        return sendQuestion(
            api,
            event,
            game
        );
    }

    /* =====================================================
     * SAI
     * ===================================================== */

    /*
     * Không unsend tin nhắn sai.
     */

    let amount = 0;

    for (
        const level of
        Object.keys(
            SAFE_LEVELS
        )
    ) {

        if (
            game.index + 1 >=
            Number(level)
        ) {

            amount =
                SAFE_LEVELS[
                    level
                ];
        }
    }

    return finishGame({

        api,

        event,

        game,

        amount,

        reason:
            `💥 Bạn đã trả lời sai!\n` +
            `✅ Đáp án đúng: ${question.a}`
    });
};