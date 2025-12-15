import React, { useEffect, useState } from "react";
import {
  Container,
  Card,
  Table,
  Badge,
  Alert,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";
import axios from "axios";
import moment from "moment";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const DoctorDashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    // Kiểm tra roleId = 2 (Bác sĩ)
    if (user && user.roleId === 2) {
      fetchBookings(user.id, selectedDate);
    }
  }, [selectedDate]);

  const fetchBookings = async (doctorId, date) => {
    setIsLoading(true);
    try {
      const formattedDate = moment(date).format("YYYY-MM-DD");
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:8080/api/bookings/doctor-schedule?doctorId=${doctorId}&date=${formattedDate}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data && res.data.EC === 0) {
        setBookings(res.data.DT);
      } else {
        setBookings([]);
      }
    } catch (error) {
      console.log("Lỗi lấy lịch:", error);
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "confirmed":
        return <Badge bg="success">Đã xác nhận</Badge>;
      case "pending":
      case "PENDING": // Backend có thể trả về chữ hoa
        return (
          <Badge bg="warning" text="dark">
            Chờ duyệt
          </Badge>
        );
      case "completed":
        return <Badge bg="primary">Hoàn thành</Badge>;
      case "cancelled":
        return <Badge bg="danger">Đã hủy</Badge>;
      default:
        return <Badge bg="secondary">{status}</Badge>;
    }
  };

  // Helper format giờ (08:00:00 -> 08:00)
  const formatTime = (time) => {
    if (!time) return "";
    return time.substring(0, 5);
  };

  return (
    <Container fluid className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-primary fw-bold m-0">
          <i className="bi bi-speedometer2 me-2"></i>Dashboard Bác sĩ
        </h2>
      </div>

      {/* KHU VỰC CHỌN NGÀY */}
      <Card className="shadow-sm border-0 mb-4 bg-white rounded-4">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={8}>
              <Alert variant="info" className="m-0 border-0">
                <i className="bi bi-calendar-check me-2"></i>
                Đang xem lịch hẹn ngày:{" "}
                <strong>{moment(selectedDate).format("DD/MM/YYYY")}</strong>
              </Alert>
            </Col>
            <Col md={4} className="text-md-end mt-3 mt-md-0">
              <div className="d-flex align-items-center justify-content-md-end gap-2">
                <span className="fw-bold text-secondary">Chọn ngày xem:</span>
                <DatePicker
                  selected={selectedDate}
                  onChange={(date) => setSelectedDate(date)}
                  dateFormat="dd/MM/yyyy"
                  className="form-control border-primary fw-bold text-center text-primary"
                />
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* DANH SÁCH LỊCH HẸN */}
      <Card className="shadow border-0 rounded-4 overflow-hidden">
        <Card.Header className="bg-white py-3 border-bottom">
          <h5 className="m-0 fw-bold text-secondary">
            <i className="bi bi-list-ul me-2"></i>Danh Sách Bệnh Nhân
          </h5>
        </Card.Header>
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <Table striped hover responsive className="m-0 align-middle">
              <thead className="bg-light text-secondary">
                <tr>
                  <th className="py-3 ps-3">Thời gian</th>
                  <th className="py-3">Bệnh nhân</th>
                  <th className="py-3">Thông tin liên hệ</th>
                  <th className="py-3">Dịch vụ đăng ký</th>
                  <th className="py-3">Trạng thái</th>
                  <th className="py-3">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {bookings && bookings.length > 0 ? (
                  bookings.map((item) => (
                    <tr key={item.id}>
                      <td className="ps-3">
                        <Badge
                          bg="light"
                          text="primary"
                          className="border border-primary px-2 py-1 fs-6"
                        >
                          {formatTime(item.timeStart)} -{" "}
                          {formatTime(item.timeEnd)}
                        </Badge>
                      </td>
                      <td>
                        <div
                          className="fw-bold text-primary"
                          style={{ fontSize: "1.05rem" }}
                        >
                          {item.User ? item.User.fullName : "Ẩn danh"}
                        </div>
                      </td>
                      <td>
                        <div>
                          <i className="bi bi-telephone me-1 text-muted"></i>
                          {item.User ? item.User.phone : "--"}
                        </div>
                        <div
                          className="small text-muted text-truncate"
                          style={{ maxWidth: "200px" }}
                        >
                          <i className="bi bi-geo-alt me-1"></i>
                          {item.User ? item.User.address : "--"}
                        </div>
                      </td>

                      <td>
                        {item.services && item.services.length > 0 ? (
                          item.services.map((s, idx) => (
                            <div
                              key={idx}
                              className="d-flex align-items-center"
                            >
                              <i className="bi bi-check2-circle me-1 text-success"></i>
                              {s.nameService}
                            </div>
                          ))
                        ) : (
                          <span className="text-muted fst-italic">
                            Khám thường
                          </span>
                        )}
                      </td>
                      <td>{getStatusBadge(item.status)}</td>
                      <td>
                        <span className="text-muted small">
                          {item.description || "Không có ghi chú"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center py-5">
                      <div
                        className="text-muted mb-2"
                        style={{ fontSize: "3rem" }}
                      >
                        <i className="bi bi-calendar-x"></i>
                      </div>
                      <h5 className="text-muted">
                        Không có lịch hẹn nào vào ngày này.
                      </h5>
                      <p className="text-secondary mb-0">
                        Vui lòng chọn ngày khác.
                      </p>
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

export default DoctorDashboard;
