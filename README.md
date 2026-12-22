# 🧬 BioGuard: Đại Chiến Hệ Miễn Dịch

> Game phòng thủ (tower defense) giáo dục trên trình duyệt: người chơi vào vai "chỉ huy hệ miễn dịch", dùng tế bào miễn dịch và vắc-xin bảo vệ Trái Tim khỏi virus, vi khuẩn và siêu vi khuẩn kháng thuốc.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

Sản phẩm dự thi **Hội thi Tìm kiếm tài năng CNTT 2026 (lần thứ 11)** – HUTECH, **Bảng B: Phần mềm**.

---

## 📖 Giới thiệu

**BioGuard** biến kiến thức miễn dịch học thành luật chơi thật, để người chơi học bằng cách ra quyết định thay vì đọc sách:

- Virus **không** bị kháng sinh tiêu diệt, người chơi phải dùng Tế bào B và Vắc-xin.
- Lạm dụng kháng sinh làm thanh **Nguy cơ Kháng thuốc** tăng lên. Khi đạt 100%, **Siêu vi khuẩn MRSA** đột biến xuất hiện ngay giữa trận.
- Mỗi màn kết thúc bằng một **Bài Học Y Khoa** gắn với chính những gì người chơi vừa trải qua.

**Đối tượng:** học sinh, sinh viên và người dùng phổ thông muốn hiểu vì sao không nên tự ý dùng kháng sinh.

## 🖼️ Hình ảnh

<!-- Thay bằng ảnh chụp màn hình của bạn, lưu trong thư mục docs/screenshots -->
| Màn hình chính | Đang chiến đấu |
|---|---|
| ![Màn hình chính](docs/screenshots/01-title.png) | ![Gameplay](docs/screenshots/02-gameplay.png) |

| Nguy cơ kháng thuốc | Boss Cơn Bão Cytokine |
|---|---|
| ![Kháng thuốc](docs/screenshots/03-resistance.png) | ![Boss](docs/screenshots/04-boss.png) |

## ✨ Tính năng chính

- **4 loại tế bào miễn dịch (tháp):**
  - Đại Thực Bào: đánh lan, mạnh với đàn vi khuẩn.
  - Tế Bào B: làm chậm và khắc chế virus.
  - Tế Bào T Sát Thủ: xuyên giáp, mạnh với MRSA và Boss.
  - Tế Bào Nhớ: tăng tốc đánh cho tháp xung quanh và tạo thêm ATP.
- **5 loại mầm bệnh:** Vi Khuẩn Thường, Virus Cúm, Virus Sốt Xuất Huyết, Siêu Vi Khuẩn MRSA, Boss Cơn Bão Cytokine.
- **3 màn chơi:** Cảm Cúm Mùa (Dễ), Dịch Sốt Xuất Huyết (Trung bình), Khủng Hoảng Kháng Kháng Sinh (Khó, có Boss).
- **2 kỹ năng chủ động:** Vắc-xin (thêm ATP, tăng tốc độ đánh và sát thương toàn đội) và Kháng Sinh (diệt ngay vi khuẩn thường nhưng tăng Nguy cơ Kháng thuốc).
- **Đặt, nâng cấp (tối đa 3 cấp) và bán tháp** để thu lại ATP.
- **Bio-Wiki:** bách khoa trong game về tế bào miễn dịch, mầm bệnh và khoa học y tế.
- **Bảng xếp hạng** có lưu trên server, điểm được tính ở phía server.
- **Hỗ trợ điện thoại:** đặt tháp bằng cảm ứng (chạm xem trước, bấm xác nhận), toàn màn hình, tự tạm dừng khi chuyển tab.
- Âm thanh tổng hợp bằng Web Audio API, toàn bộ đồ họa vẽ bằng mã trên HTML5 Canvas (60 fps).

## 🎮 Cách chơi

1. Nhập tên (để lên bảng xếp hạng) và chọn một màn chơi.
2. Chọn tháp ở thanh dưới, đặt **ngoài lòng mạch máu**, không đè lên tháp khác.
3. Bấm **Bắt đầu Đợt 1**. Mầm bệnh đi theo mạch máu về phía Trái Tim (20 máu).
4. Quản lý ATP, nâng cấp tháp, dùng Vắc-xin và Kháng sinh đúng lúc.
5. Thắng màn khi tiêu diệt hết các đợt. Số sao (1–3) phụ thuộc lượng máu còn lại.

| Điều khiển | Máy tính | Điện thoại |
|---|---|---|
| Chọn tháp | Phím `1`–`4` hoặc bấm thẻ tháp | Chạm thẻ tháp |
| Đặt tháp | Bấm vào bản đồ | Chạm để xem trước, bấm **Đặt tháp** |
| Hủy / bỏ chọn | `Esc` hoặc chuột phải | Bấm **Hủy** |
| Tạm dừng | `Space` | Nút tạm dừng |
| Nâng cấp / bán tháp | Bấm vào tháp đã đặt | Chạm vào tháp đã đặt |

## 🛠️ Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Giao diện | React 18, TypeScript, Tailwind CSS, Lucide Icons |
| Đồ họa game | HTML5 Canvas (vòng lặp 60 fps, hiệu ứng hạt, sóng xung kích) |
| Âm thanh | Web Audio API (tự tổng hợp, không cần tệp âm thanh) |
| Build tool | Vite 5 |
| Backend | Node.js, Express 4 |
| Lưu trữ | Tệp JSON (ghi nguyên tử, không cần cài database) |

## 📁 Cấu trúc dự án

```
bioguard/
├── server/
│   ├── index.js          # Express: API bảng xếp hạng + phục vụ bản build
│   └── data/scores.json  # Dữ liệu điểm (tự tạo khi có người thắng màn)
├── src/
│   ├── App.tsx           # Toàn bộ logic và giao diện game
│   ├── api.ts            # Gọi API từ frontend
│   ├── main.tsx          # Điểm khởi chạy React
│   └── index.css         # Tailwind và CSS responsive
├── index.html
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

## 🚀 Cài đặt và chạy

**Yêu cầu:** Node.js 18 trở lên.

```bash
# 1. Tải mã nguồn
git clone https://github.com/thao1123lls-code/BioGuard.git
cd BioGuard

# 2. Cài thư viện
npm install
```

**Chạy chế độ phát triển** (web tại http://localhost:5173, API tự proxy sang cổng 3000):

```bash
npm run dev
```

**Chạy bản production** (tại http://localhost:3000):

```bash
npm run build
npm start
```

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy đồng thời server và Vite dev server |
| `npm run build` | Build giao diện vào thư mục `dist/` |
| `npm start` | Chạy server Express, phục vụ `dist/` và API |

Biến môi trường: `PORT` (mặc định `3000`).

## 🔌 API

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra server hoạt động |
| `GET` | `/api/leaderboard` | Top 20 người chơi theo tổng điểm |
| `POST` | `/api/scores` | Gửi kết quả một màn đã thắng |

**Ví dụ gửi điểm:**

```bash
curl -X POST http://localhost:3000/api/scores \
  -H "Content-Type: application/json" \
  -d '{"name":"Thao","level":0,"hp":18,"kills":62,"seconds":240}'
```

```json
{ "score": 3340, "stars": 3, "rank": 1, "total": 1 }
```

**Quy tắc tính điểm (thực hiện ở server):**

```
sao   = 3 nếu hp ≥ 17, 2 nếu hp ≥ 10, ngược lại 1
điểm  = kills × 10 + hp × 50 + sao × 300
        + max(0, 600 − giây) × 2 + (màn + 1) × 200
```

Mỗi người chơi giữ điểm cao nhất ở từng màn; bảng xếp hạng xếp theo tổng điểm các màn.

**Kiểm tra hợp lệ:** tên 2–20 ký tự, màn 0–2, HP 1–20, số mầm bệnh tiêu diệt không vượt tổng số của màn, thời gian 30–7200 giây; giới hạn 20 yêu cầu/phút theo IP. Đây là lớp kiểm tra cơ bản, không phải chống gian lận tuyệt đối vì game chạy phía trình duyệt.

## ☁️ Triển khai (ví dụ: Render)

1. Đẩy mã nguồn lên GitHub.
2. Tạo **Web Service** mới trên Render và chọn repo này.
3. Cấu hình:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Lưu ý: ổ đĩa của gói miễn phí không lưu vĩnh viễn, nên `scores.json` có thể bị xóa khi khởi động lại hoặc triển khai lại. Muốn lưu lâu dài, hãy chuyển sang cơ sở dữ liệu (xem lộ trình bên dưới).

## 🧪 Giá trị giáo dục

| Cơ chế trong game | Kiến thức tương ứng |
|---|---|
| Đại Thực Bào | Thực bào vi khuẩn (miễn dịch bẩm sinh) |
| Tế Bào B | Tiết kháng thể gắn vào gai protein của virus |
| Tế Bào T Sát Thủ (CD8+) | Phá hủy tế bào nhiễm bệnh |
| Tế Bào Nhớ và Vắc-xin | Trí nhớ miễn dịch, nguyên lý của vắc-xin |
| Thanh Nguy cơ Kháng thuốc, MRSA | Lạm dụng kháng sinh làm xuất hiện vi khuẩn kháng thuốc |

## 🗺️ Lộ trình phát triển

- [ ] Thêm màn chơi và mầm bệnh mới (lao, COVID-19, HIV), thêm tế bào NK và tế bào T hỗ trợ.
- [ ] Chuyển lưu trữ sang cơ sở dữ liệu (PostgreSQL hoặc SQLite), thêm tài khoản và đồng bộ tiến trình.
- [ ] Bảng điều khiển cho giáo viên: tạo lớp, giao nhiệm vụ, xem kết quả học sinh.
- [ ] Câu hỏi kiểm tra kiến thức sau mỗi màn.
- [ ] Đóng gói PWA để cài như ứng dụng trên điện thoại.
- [ ] Đa ngôn ngữ (Việt, Anh) và chế độ thi đấu nhiều người chơi.
- [ ] Xác thực kết quả trận ở phía server để chống gian lận mạnh hơn.

## 👤 Tác giả

**Hoàng Phương Thảo**
Hội thi Tìm kiếm tài năng CNTT 2026 – Khoa CNTT, Trường Đại học Công nghệ TP.HCM (HUTECH)
GitHub: [@thao1123lls-code](https://github.com/thao1123lls-code)