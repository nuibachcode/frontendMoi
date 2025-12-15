import React, { useState, useEffect } from "react";
import {
  Container,
  Card,
  Form,
  Button,
  Row,
  Col,
  Table,
  Badge,
  Alert,
  Spinner,
} from "react-bootstrap";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import axios from "axios";
import moment from "moment";

// Danh sách khung giờ mẫu
const timeSlots = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];

const ScheduleManagement = () => {
  // --- STATE ---
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [timeRange, setTimeRange] = useState({ start: "", end: "" });
  const [maxPatient, setMaxPatient] = useState(5);
  const [schedules, setSchedules] = useState([]);

  const [statusMsg, setStatusMsg] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Lấy thông tin user
  const user = JSON.parse(localStorage.getItem("user"));

  // Helper: Lấy Header Token
  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  // Helper: Format giờ (Cắt bỏ giây: 08:00:00 -> 08:00)
  const formatTime = (timeString) => {
    if (!timeString) return "";
    // Lấy 5 ký tự đầu tiên
    return timeString.substring(0, 5);
  };

  // --- 1. LOAD DANH SÁCH LỊCH ---
  useEffect(() => {
    if (user && user.id) {
      fetchSchedules();
    }
  }, []);

  const fetchSchedules = async () => {
    setIsLoading(true);
    try {
      if (!user || !user.id) return;

      const res = await axios.get(
        `http://localhost:8080/api/schedules/doctor?doctorId=${user.id}`,
        getAuthHeaders()
      );

      if (res.data && res.data.EC === 0) {
        setSchedules(res.data.DT);
      } else {
        console.log("Lỗi backend:", res.data.EM);
      }
    } catch (e) {
      console.log("Lỗi lấy lịch:", e);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 2. TẠO LỊCH MỚI ---
  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    setStatusMsg(null);

    // Validation
    if (!selectedDate || !timeRange.start || !timeRange.end) {
      setStatusMsg({ type: "warning", text: "Vui lòng chọn ngày và giờ!" });
      return;
    }
    if (timeRange.start >= timeRange.end) {
      setStatusMsg({
        type: "danger",
        text: "Giờ kết thúc phải sau giờ bắt đầu!",
      });
      return;
    }

    const formattedDate = moment(selectedDate).format("YYYY-MM-DD");

    try {
      const payload = {
        doctorId: user.id,
        dateWork: formattedDate,
        timeStart: timeRange.start,
        timeEnd: timeRange.end,
        maxPatient: parseInt(maxPatient),
        description: "Lịch khám bệnh",
      };

      const res = await axios.post(
        "http://localhost:8080/api/schedules",
        payload,
        getAuthHeaders()
      );

      if (res.data.EC === 0) {
        setStatusMsg({ type: "success", text: "Đăng ký lịch thành công!" });
        fetchSchedules();
        setTimeRange({ start: "", end: "" });
      } else {
        setStatusMsg({ type: "danger", text: res.data.EM || "Lỗi tạo lịch" });
      }
    } catch (error) {
      setStatusMsg({ type: "danger", text: "Lỗi kết nối Server" });
    }
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // --- 3. XÓA LỊCH ---
  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc muốn xóa lịch này?")) {
      try {
        const res = await axios.delete(
          `http://localhost:8080/api/schedules/${id}`,
          getAuthHeaders()
        );

        if (res.data.EC === 0) {
          setStatusMsg({ type: "success", text: "Xóa lịch thành công" });
          fetchSchedules();
        } else {
          alert(res.data.EM);
        }
      } catch (e) {
        alert("Không thể xóa lịch này (có thể đã có bệnh nhân đặt).");
      }
    }
  };

  return (
    <Container fluid className="py-4">
      <h2 className="text-primary fw-bold mb-4 border-bottom pb-2">
        <i className="bi bi-calendar-check me-2"></i>Quản lý Lịch Làm Việc
      </h2>

      {statusMsg && (
        <Alert
          variant={statusMsg.type}
          onClose={() => setStatusMsg(null)}
          dismissible
        >
          {statusMsg.text}
        </Alert>
      )}

      {/* --- FORM ĐĂNG KÝ --- */}
      <Card className="shadow-sm border-0 mb-4 rounded-4">
        <Card.Header className="bg-primary text-white fw-bold py-3">
          <i className="bi bi-plus-circle me-2"></i>Đăng Ký Ca Làm Việc Mới
        </Card.Header>
        <Card.Body className="p-4">
          <Form onSubmit={handleCreateSchedule}>
            <Row className="g-3">
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Chọn Ngày</Form.Label>
                  <div className="d-block">
                    <DatePicker
                      selected={selectedDate}
                      onChange={(date) => setSelectedDate(date)}
                      dateFormat="dd/MM/yyyy"
                      className="form-control"
                      minDate={new Date()}
                    />
                  </div>
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Bắt đầu</Form.Label>
                  <Form.Select
                    value={timeRange.start}
                    onChange={(e) =>
                      setTimeRange({ ...timeRange, start: e.target.value })
                    }
                    required
                  >
                    <option value="">-- Giờ --</option>
                    {timeSlots.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Kết thúc</Form.Label>
                  <Form.Select
                    value={timeRange.end}
                    onChange={(e) =>
                      setTimeRange({ ...timeRange, end: e.target.value })
                    }
                    required
                  >
                    <option value="">-- Giờ --</option>
                    {timeSlots.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={2}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Max Khách</Form.Label>
                  <Form.Control
                    type="number"
                    min="1"
                    max="50"
                    value={maxPatient}
                    onChange={(e) => setMaxPatient(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <div className="text-end mt-4">
              <Button
                variant="success"
                type="submit"
                className="px-4 fw-bold shadow-sm"
              >
                <i className="bi bi-save me-2"></i> Lưu Lịch
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>

      {/* --- DANH SÁCH LỊCH --- */}
      <Card className="shadow border-0 rounded-4 overflow-hidden">
        <Card.Header className="bg-white fw-bold py-3 border-bottom">
          <h5 className="m-0 text-secondary">Danh Sách Lịch Đã Đăng Ký</h5>
        </Card.Header>
        <Card.Body className="p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <Table striped hover responsive className="align-middle m-0">
              <thead className="bg-light text-secondary">
                <tr>
                  <th className="ps-4 py-3">Ngày làm việc</th>
                  <th>Thời gian</th>
                  <th className="text-center">Số lượng khách (Max)</th>
                  <th className="text-center">Trạng thái</th>
                  <th className="text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {schedules && schedules.length > 0 ? (
                  schedules.map((schedule) => (
                    <tr key={schedule.id}>
                      <td className="ps-4 fw-bold text-dark">
                        {moment(schedule.dateWork).format("DD/MM/YYYY")}
                      </td>

                      <td>
                        {/* FORMAT LẠI GIỜ Ở ĐÂY */}
                        <Badge
                          bg="light"
                          text="primary"
                          className="border border-primary px-3 py-2 fs-6"
                        >
                          {formatTime(schedule.timeStart)} -{" "}
                          {formatTime(schedule.timeEnd)}
                        </Badge>
                      </td>

                      <td className="fw-bold text-center fs-5 text-secondary">
                        {schedule.maxPatient}
                      </td>

                      <td className="text-center">
                        <Badge bg="success" className="px-2 py-1">
                          Hoạt động
                        </Badge>
                      </td>

                      <td className="text-center">
                        <Button
                          variant="outline-danger"
                          className="border-0 rounded-circle"
                          size="sm"
                          title="Xóa lịch"
                          onClick={() => handleDelete(schedule.id)}
                        >
                          <i className="bi bi-trash fs-5"></i>
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">
                      <div className="mb-2" style={{ fontSize: "2rem" }}>
                        <i className="bi bi-calendar-x"></i>
                      </div>
                      Chưa có lịch làm việc nào được đăng ký.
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

export default ScheduleManagement;
