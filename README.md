# BioGuard: Đại Chiến Hệ Miễn Dịch

Game phòng thủ (tower defense) giáo dục về hệ miễn dịch. Bảng B – Phần mềm, hội thi Tìm kiếm tài năng CNTT 2026.

## Chạy

```bash
npm install
npm run dev      # phát triển: web http://localhost:5173 (API tự proxy sang :3000)
# hoặc chạy bản production:
npm run build
npm start        # http://localhost:3000
```

Yêu cầu Node.js 18 trở lên.

## Kiến trúc

- `src/App.tsx`: toàn bộ game (Canvas 60fps, 4 loại tháp, 5 loại mầm bệnh, 3 màn, Boss, Bio-Wiki).
- `src/api.ts`: gọi API.
- `server/index.js`: Express. `GET /api/leaderboard`, `POST /api/scores`, phục vụ bản build.
- `server/data/scores.json`: dữ liệu điểm (tự tạo khi có người thắng màn).

## Chống gian lận cơ bản

Điểm được tính ở server từ HP, số mầm bệnh, thời gian; server kiểm tra khoảng giá trị hợp lệ
và giới hạn tần suất gửi theo IP. Đây là kiểm tra hợp lý, không phải chống gian lận tuyệt đối vì game chạy phía client.

## Phím tắt

1-4 chọn tháp, Space tạm dừng, Esc hủy, chuột phải hủy chọn.
