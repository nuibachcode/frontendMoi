import React, { useEffect, useState } from "react";
import {
  Container,
  Card,
  Table,
  Badge,
  Button,
  Spinner,
} from "react-bootstrap";
import axios from "axios";
import moment from "moment";
import { useNavigate } from "react-router-dom";

const BookingHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Lấy thông tin User thật từ LocalStorage (thay vì fix cứng)
    const user = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (user && user.id && token) {
      fetchHistory(user.id, token);
    } else {
      // Nếu chưa đăng nhập, chuyển hướng hoặc thông báo
      console.log("Chưa đăng nhập");
      // navigate("/login");
    }
  }, []);

  const fetchHistory = async (patientId, token) => {
    setLoading(true);
    try {
      // GỌI API CHUẨN ĐÃ ĐỊNH NGHĨA Ở BACKEND
      // URL: /api/bookings/patient/{id}
      const res = await axios.get(
        `http://localhost:8080/api/bookings/patient/${patientId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Cấu trúc trả về: { EC: 0, EM: "...", DT: [...] } hoặc { code: 200, result: [...] }
      // Tùy vào wrapper ApiResponse của bạn.
      // Ở đây tôi giả định bạn dùng ApiResponse chuẩn: { status: 0, message: "...", data: [...] }
      // Hoặc nếu dùng code cũ của bạn là: { EC: 0, DT: [...] }

      if (
        res.data &&
        (res.data.EC === 0 ||
          res.data.code === 200 ||
          res.data.status === "success")
      ) {
        // Lấy dữ liệu từ DT hoặc data hoặc result tùy format
        const data = res.data.DT || res.data.data || res.data.result || [];
        setHistory(data);
      }
    } catch (error) {
      console.error("Lỗi khi lấy lịch sử:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    // Chuyển về chữ thường để so sánh cho an toàn
    const s = (status || "").toLowerCase();
    switch (s) {
      case "confirmed":
        return <Badge bg="primary">Đã xác nhận</Badge>;
      case "pending":
        return (
          <Badge bg="warning" text="dark">
            Chờ xác nhận
          </Badge>
        );
      case "completed":
        return <Badge bg="success">Hoàn thành</Badge>;
      case "cancelled":
        return <Badge bg="danger">Đã hủy</Badge>;
      default:
        return <Badge bg="secondary">{status}</Badge>;
    }
  };

  return (
    <Container className="my-5 pt-5" style={{ minHeight: "80vh" }}>
      <h2 className="text-primary fw-bold mb-4 text-uppercase border-bottom pb-2">
        <i className="bi bi-clock-history me-2"></i> Lịch Sử Khám Bệnh
      </h2>

      <Card className="shadow border-0 rounded-4 overflow-hidden">
        <Card.Header className="bg-white py-3">
          <span className="fw-bold text-secondary">
            Danh sách các cuộc hẹn của bạn
          </span>
        </Card.Header>
        <Card.Body className="p-0">
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <Table striped hover responsive className="m-0 align-middle">
              <thead className="bg-light text-secondary">
                <tr>
                  <th className="py-3 ps-4">Mã</th>
                  <th>Thời gian</th>
                  <th>Bác sĩ</th>
                  <th>Dịch vụ</th>
                  <th>Chi phí</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {history && history.length > 0 ? (
                  history.map((item) => (
                    <tr key={item.id}>
                      <td className="ps-4 fw-bold text-primary">#{item.id}</td>

                      {/* 1. THỜI GIAN */}
                      <td>
                        <div className="fw-bold">
                          {item.dateBooking
                            ? moment(item.dateBooking).format("DD/MM/YYYY")
                            : ""}
                        </div>
                        <small className="text-muted">
                          {item.timeStart} - {item.timeEnd}
                        </small>
                      </td>

                      {/* 2. BÁC SĨ (Lấy trực tiếp từ DTO phẳng) */}
                      <td>
                        <span className="fw-semibold text-dark">
                          {item.doctorName || "Đang cập nhật"}
                        </span>
                      </td>

                      {/* 3. DỊCH VỤ (Backend trả về List<String>) */}
                      <td>
                        {item.serviceNames && item.serviceNames.length > 0 ? (
                          item.serviceNames.map((name, idx) => (
                            <div key={idx} className="small text-secondary">
                              • {name}
                            </div>
                          ))
                        ) : (
                          <span className="text-muted fst-italic small">
                            Khám thường
                          </span>
                        )}
                      </td>

                      {/* 4. TỔNG TIỀN (Backend đã tính sẵn) */}
                      <td className="fw-bold text-success">
                        {item.totalAmount
                          ? Number(item.totalAmount).toLocaleString("vi-VN")
                          : "0"}{" "}
                        đ
                      </td>

                      {/* 5. TRẠNG THÁI */}
                      <td>{getStatusBadge(item.status)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-5">
                      <div
                        className="text-muted mb-2"
                        style={{ fontSize: "2rem" }}
                      >
                        <i className="bi bi-calendar2-x"></i>
                      </div>
                      <h5 className="text-muted">
                        Bạn chưa có lịch sử khám nào.
                      </h5>
                      <Button
                        variant="primary"
                        className="mt-3"
                        onClick={() => navigate("/booking")}
                      >
                        Đặt lịch ngay
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default BookingHistory;
