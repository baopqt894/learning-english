# Kiểm tra bản nâng cấp đồ họa

Đợt kiểm tra ngày 11/11/2026.

## Bằng chứng đã quan sát

- 10 PNG trong `public/art/`; các chân dung và sprite có kênh alpha thật. Hai sprite sheet là 1254×1254, bố trí 4 cột × 2 hàng, mỗi sheet đủ 8 khung.
- Canvas desktop tại (0, 0), kích thước 1280×720, bằng viewport 1280×720; tài liệu không cuộn dọc/ngang ngoài màn chơi.
- Canvas mobile tại (0, 0), kích thước khoảng 390×844, bằng viewport 390×844; chỉ sai số hiển thị subpixel dưới 1px ở chiều rộng.
- Khi chọn địa điểm, chỉ số khung nhân vật đổi từ 0 sang 6 trong lúc đi. Thư viện hình có hai phần xem hoạt ảnh dùng `cadet-walk`; vị trí khung nền đổi từ hàng trên sang hàng dưới.
- Tám ảnh tĩnh trong gallery đều tải xong với naturalWidth > 0; hai phần còn lại là preview hoạt ảnh bằng atlas.
- Nhật ký console của cảnh nâng cấp chưa có lỗi shader hay tải tài nguyên ở các lượt đã kiểm tra.
- Gộp hình học giảm mẫu số lệnh vẽ từ 1.612 xuống 284; số lệnh thực tế thay đổi theo khung cập nhật bóng. Chế độ Nhẹ có thể tắt bóng, bướm và hạt trang trí.
- 5 kiểm thử logic đã đạt, bao gồm toàn bộ sáu nhiệm vụ, phần thưởng một lần, vị trí hội thoại, xác nhận ngày trả/tổng tiền, ngân sách và dữ liệu lưu.

## Kiểm tra đóng gói cuối cùng

- `npm run build`: đạt, gồm biên dịch TypeScript và tạo trang production.
- `npm run lint`: đạt sau các thay đổi giao diện cuối.
- `npm test`: 5/5 đạt sau các thay đổi cuối.
- `npm audit`: không báo lỗ hổng; phụ thuộc không đổi trong đợt nâng cấp đồ họa.
- Trang chính và cả 10 PNG đều trả HTTP 200 tại bản chạy production.
- Trình duyệt production: canvas tại (0, 0), khoảng 946×819 bằng viewport 946×819; sai số subpixel dưới 1px.
- Đã quan sát việc thu gọn hai HUD, zoom camera, đến gặp Minh và mở/đóng hội thoại. Chân dung trên khung hẹp đã được dịch để không che nút micro hay ô nhập.
- HUD bị thu gọn và khu vực nhiệm vụ khi đang hội thoại dùng `inert` để không giữ các điểm focus vô hình.
- Fullscreen API bị khung trình duyệt trong ứng dụng từ chối ở lượt thử; game hiển thị thông báo thay thế. Chế độ canvas phủ viewport vẫn hoạt động. Có thể dùng nút toàn màn hình trong trình duyệt cho phép hoặc F11 trên máy tính.
- Không gửi câu trả lời hoặc đặt lại dữ liệu học viên trong phiên production đã tồn tại.

Các số FPS trong phiên phát triển không được dùng làm cam kết cho máy phòng Tin học; tab/nền cửa sổ có thể bị trình duyệt giảm nhịp vẽ.

## Ảnh kiểm tra

- [Bản khởi tạo](previews/campusquest-desktop.jpg).
- [Màn chơi nâng cấp](previews/campusquest-fullscreen-v2.jpg).
- [Chân dung hội thoại](previews/campusquest-conversation-v2.jpg).

## Đối chiếu mục tiêu

| Yêu cầu | Bằng chứng |
| --- | --- |
| Review và tìm tham khảo | `art-direction.md`, các nguồn CPVM/Palia/website trường đã đối chiếu |
| Thêm hình chi tiết | 10 tài nguyên được lưu và tích hợp; manifest/prompt nguyên văn trong `art-prompts.json` |
| Màn chơi toàn khung | Số đo canvas/viewport desktop, mobile và production; ảnh màn chơi mới |
| Thêm nhiều đồ họa trong cảnh | Kiến trúc, cây, hoa, vật liệu sân, quầy, giá sách, ánh sáng và ảnh chân dung đã dựng trong bản chạy |
| Có hoạt ảnh | Hai atlas 8 khung, chỉ số khung thay đổi khi đi, preview atlas lặp trong gallery, hiệu ứng môi trường và giao diện |
| Giữ luồng nhiệm vụ hoạt động | 5 kiểm thử bao phủ sáu nhiệm vụ và kiểm tra mở hội thoại ở bản chạy |

## Sân trường 3D trên điện thoại · 30/11/2026

Ở sân trường, mỗi cụm vật thể tĩnh có biên riêng để renderer có thể bỏ qua các cụm nằm ngoài vùng nhìn của camera hoặc ngoài vùng đổ bóng. Các luống rau, sân thi đấu và công trình dùng lại đỉnh chung của tam giác. Những phòng như bếp, phòng nhạc, phòng ngoại ngữ và nhà ăn dựng nội thất khi người chơi đến gần cửa hoặc đăng nhập ở trong phòng. Đồ dùng từ thư viện GLB được nạp một lần cho cả phiên.

Trong hai lượt Chrome WebGL ở khung 390 × 844, cùng vị trí xuất phát, tổng số byte truyền qua WebGL `bufferData` đến khung hình đầu của sân trường giảm từ 98.962.890 xuống 68.899.776. Phép đo này tính dữ liệu bộ đệm hình học và các buffer khác của WebGL. Dung lượng tải qua mạng, bộ nhớ GPU cực đại và FPS cần phép đo riêng.

Luồng chơi thử đi từ bên ngoài đến bếp bằng bản đồ, mở mái, kiểm tra bếp nấu và khay đã xuất hiện, đến lò nướng, làm hai bước bài tiếng Anh rồi trở lại cùng phòng. Trình duyệt chỉ yêu cầu thư viện đồ dùng một lần trong suốt lượt này.

Bốn phòng có nhiều đồ dùng riêng cũng tách phần kiến trúc khỏi nội thất. Kiểm tra bằng cách đăng nhập lần lượt ngay trong mỗi phòng cho thấy số tam giác của nội thất trước và sau khớp nhau.

| Phòng | Số tam giác nội thất |
| --- | ---: |
| A1 | 176.610 |
| A2 | 97.942 |
| Nhà ở học viên B | 305.490 |
| Phòng tin học | 135.314 |

Ở mỗi điểm đăng nhập, chỉ nội thất của phòng đang đứng được dựng trong bốn phòng này. PC-09 vẫn mở được bài kiểm tra và cho phép trở lại lớp.

### Hai học viên đi qua dãy máy tính

Tại PC-04, hai vị trí hợp lệ cách nhau khoảng 2,6 m nhưng đường chéo giữa chúng cắt qua ghế. Trong lượt tái hiện trên bản `5e7f728`, nhân vật trên màn hình bạn cùng lớp nằm trong vùng cấm đi ở 65 trong 90 khung hình đang di chuyển. Với cùng hai vị trí, lượt thử sau khi sửa ghi nhận 0 trong 90 khung hình đi vào vùng này. Nhân vật vẫn đến đúng tọa độ do người chơi gửi. Khi khoảng cách quá xa hoặc không tìm được đường vòng ngắn, game dùng vị trí mới nhất.

Một lượt riêng dùng hai cửa sổ Chrome trong sân vận động để kiểm tra chuyển từ đi bộ sang chạy rồi thả phím. Máy quan sát hiển thị lần lượt các chuyển động Standard Walk, Running và Idle của An. Các phép thử này kiểm tra chuyển động giữa hai tài khoản. Chúng chưa đo tốc độ khung hình của cả lớp học đông người.

### Cảnh thi bơi và chạy trên điện thoại

Khi camera thi đấu đứng yên, game giữ màu và độ sâu của khán đài, cây và thành bể. Mỗi khung hình vẫn cập nhật vận động viên, mặt nước và vệt bơi. Đổi kích thước, đổi góc máy hoặc khôi phục WebGL sẽ dựng lại cảnh nền. Rời cuộc đua trả các đối tượng về khuôn viên và giải phóng bộ đệm.

Hai lượt đo 8 giây trên cùng Chrome Android giả lập, rộng 411 CSS pixel, thi bơi một mình từ bàn đăng ký:

| Chỉ số trung vị | Trước | Sau |
| --- | ---: | ---: |
| Lượt vẽ mỗi khung hình | 182 | 8 |
| Tam giác mỗi khung hình | 281.549 | 13.015 |
| Khoảng cách giữa hai khung hình | 349,9 ms | 133,3 ms |

Lượt sau cũng kiểm tra trả lời đúng để tiến một đoạn, rời cuộc đua và thao tác lại ở bàn đăng ký. Đây là số đo khi đã vào cuộc đua trên máy giả lập, chưa đại diện cho thời gian tải, điện thoại thật hoặc phòng đông người.

Kiểm tra tiếp phát hiện mỗi làn có hoạt ảnh bơi riêng vẫn gửi thêm 9.504 tam giác của hình nhân dự phòng tới GPU. Sau khi chỉ vẽ hình nhân cho các làn thực sự cần đến nó, cùng lượt thi bơi đơn của An ở cửa sổ Chrome rộng 412 px còn 7 lượt vẽ và 3.511 tam giác. Kiểm thử cho hai làn đổi qua lại giữa hai loại mô hình xác nhận mỗi người vẫn giữ đúng màu làn.

### Bản đồ phía sau bảng bài tập trên điện thoại

Ở bàn tai nghe, Chrome rộng 390 px vẽ lại lớp học 46 lần trong ba giây khi bảng bài tập mở. Sau khi game dựng xong tư thế đeo tai nghe rồi dừng vòng vẽ 3D, cùng phép đo ghi nhận 0 lần. Học sinh vẫn nghe và nộp câu trả lời được. Đóng bảng khởi động lại vòng vẽ và các phím di chuyển. Số lần vẽ đo bằng bộ đếm của WebGLRenderer, không phải phép đo pin hay tốc độ phát âm thanh.

Lượt kiểm tra còn đổi giữa giao diện dọc, ngang và cửa sổ rộng, trì hoãn tải GLB nội thất và thử khôi phục ngữ cảnh WebGL khi đang làm bài. Đồ dùng tới muộn làm mới khung hình. Cảnh tiếp tục chạy ở bố cục desktop có khoảng trống lớn bên cạnh bài tập. Trên điện thoại, hoạt động dùng lò nướng vẫn cập nhật hình ảnh máy trong khi học sinh thao tác.

### Ôn bài sau thử thách 10 câu ở lớp A1

Ở cửa sổ Chrome cảm ứng 375 × 812 px, phần xem lại ngay sau khi nộp bài chỉ cao 447 px. Cảnh lớp học vẫn vẽ 180 khung trong ba giây khi đọc lời giải. Sau khi kết thúc tư thế ngồi lúc nộp, phiếu chấm mở rộng lên 788 px và lớp nền ghi nhận 0 lượt vẽ trong cùng ba giây. Đóng phiếu xong, cảnh vẽ trở lại và nhân vật di chuyển được bằng bàn phím.
