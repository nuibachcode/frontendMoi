import React, { useState, useEffect } from "react";
import {
  Card,
  Button,
  Form,
  Alert,
  Row,
  Col,
  Container,
  Badge,
  Spinner,
} from "react-bootstrap";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import moment from "moment";

// --- CẤU HÌNH STYLE ---
const ACTIVE_SERVICE_BG = "#e6fffa";
const ACTIVE_SERVICE_BORDER = "#00b5ad";

const Booking = () => {
  const navigate = useNavigate();

  // --- STATE ---
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [services, setServices] = useState([]);
  const [schedules, setSchedules] = useState([]);

  const [bookingData, setBookingData] = useState({
    specialtyId: "",
    doctorId: "",
    selectedDate: new Date(),
    scheduleId: null,
    timeStart: "",
    timeEnd: "",
    serviceIds: [],
    totalPrice: 0,
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [isBooked, setIsBooked] = useState(false);
  const [user, setUser] = useState(null);

  // --- 1. KHỞI TẠO DỮ LIỆU ---
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!storedUser || !token) {
      if (window.confirm("Bạn cần đăng nhập để đặt lịch!")) {
        navigate("/account/login");
      } else {
        navigate("/");
      }
      return;
    }
    setUser(storedUser);
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // GỌI API QUA GATEWAY 8080 (DÙNG PATH MỚI ĐỂ TRÁNH LỖI 400)
      const [resDoctor, resService, resSpecialty] = await Promise.all([
        axios.get("http://localhost:8080/api/bookings/get-doctors"), // <--- Path mới
        axios.get("http://localhost:8080/api/bookings/get-services"), // <--- Path mới
        axios.get("http://localhost:8080/api/specialties"), // API Chuyên khoa
      ]);

      // 1. Set Bác sĩ (DoctorInfo)
      if (resDoctor.data && resDoctor.data.EC === 0) {
        setDoctors(resDoctor.data.DT);
      }

      // 2. Set Dịch vụ
      if (resService.data && resService.data.EC === 0) {
        setServices(resService.data.DT);
      }

      // 3. Set Chuyên khoa
      // Kiểm tra cấu trúc trả về của API Specialties (có thể là DT hoặc data)
      if (resSpecialty.data) {
        const data = resSpecialty.data.DT || resSpecialty.data.data || [];
        setSpecialties(data);
      }
    } catch (error) {
      console.log("Error fetching initial data:", error);
    }
  };

  // --- 2. LẤY LỊCH LÀM VIỆC ---
  useEffect(() => {
    if (bookingData.doctorId && bookingData.selectedDate) {
      fetchSchedule();
    }
  }, [bookingData.doctorId, bookingData.selectedDate]);

  const fetchSchedule = async () => {
    try {
      // Gọi API lấy lịch (Booking Service)
      const res = await axios.get(
        `http://localhost:8080/api/bookings/doctor-schedule?doctorId=${bookingData.doctorId}`
      );

      if (res.data.EC === 0) {
        // Lọc lịch theo ngày đã chọn ở Client
        const selectedDateStr = moment(bookingData.selectedDate).format(
          "YYYY-MM-DD"
        );
        const dailySchedules = res.data.DT.filter(
          (s) => s.dateWork === selectedDateStr
        );

        setSchedules(dailySchedules);

        // Reset giờ khi đổi ngày/bác sĩ
        setBookingData((prev) => ({
          ...prev,
          scheduleId: null,
          timeStart: "",
          timeEnd: "",
        }));
      }
    } catch (error) {
      console.log("Error fetching schedule:", error);
      setSchedules([]);
    }
  };

  // --- 3. TÍNH TỔNG TIỀN ---
  useEffect(() => {
    const total = bookingData.serviceIds.reduce((sum, serviceId) => {
      const service = services.find((s) => s.id === serviceId);
      return sum + (service ? Number(service.price) : 0);
    }, 0);
    setBookingData((prev) => ({ ...prev, totalPrice: total }));
  }, [bookingData.serviceIds, services]);

  // --- HANDLERS ---

  // Lọc bác sĩ theo chuyên khoa (Sử dụng DoctorInfo entity)
  const filteredDoctors = doctors.filter((d) => {
    if (!bookingData.specialtyId) return false;
    // So sánh specialtyId trong bảng DoctorInfo với specialtyId đang chọn
    return d.specialtyId == bookingData.specialtyId;
  });

  const handleServiceToggle = (id) => {
    const serviceId = parseInt(id);
    setBookingData((prev) => {
      const isSelected = prev.serviceIds.includes(serviceId);
      const newIds = isSelected
        ? prev.serviceIds.filter((s) => s !== serviceId)
        : [...prev.serviceIds, serviceId];
      return { ...prev, serviceIds: newIds };
    });
  };

  const handleSlotClick = (schedule) => {
    setBookingData((prev) => ({
      ...prev,
      scheduleId: schedule.id,
      timeStart: schedule.timeStart,
      timeEnd: schedule.timeEnd,
    }));
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!bookingData.scheduleId) {
      alert("Vui lòng chọn Giờ khám!");
      return;
    }
    if (bookingData.serviceIds.length === 0) {
      alert("Vui lòng chọn ít nhất 1 Dịch vụ!");
      return;
    }

    setIsProcessing(true);

    try {
      const token = localStorage.getItem("token");

      const selectedSpecialty = specialties.find(
        (s) => s.id == bookingData.specialtyId
      );
      const specialtyName = selectedSpecialty
        ? selectedSpecialty.nameSpecialty
        : "Tổng quát";

      const payload = {
        patientId: user.id,
        doctorId: bookingData.doctorId,
        scheduleId: bookingData.scheduleId,
        dateBooking: moment(bookingData.selectedDate).format("YYYY-MM-DD"),
        timeStart: bookingData.timeStart,
        timeEnd: bookingData.timeEnd,
        serviceIds: bookingData.serviceIds,
        description: `Đặt khám Web - CK ${specialtyName}`,
      };

      const res = await axios.post(
        "http://localhost:8080/api/bookings",
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.EC === 0) {
        setIsBooked(true);
      } else {
        alert(res.data.EM);
      }
    } catch (error) {
      console.log("Error booking:", error);
      alert("Lỗi hệ thống hoặc phiên đăng nhập hết hạn.");
    }
    setIsProcessing(false);
  };

  // --- RENDER UI ---
  if (isBooked) {
    return (
      <Container
        className="d-flex align-items-center justify-content-center"
        style={{ minHeight: "80vh", marginTop: "50px" }}
      >
        <Card
          className="text-center p-5 shadow-lg border-0 rounded-5"
          style={{ maxWidth: "600px" }}
        >
          <div className="mb-4 text-success display-1">
            <i className="bi bi-check-circle-fill"></i>
          </div>
          <h2 className="fw-bold mb-3">Đặt Lịch Thành Công!</h2>
          <p className="text-muted mb-4">
            Cảm ơn <strong>{user?.fullName}</strong>. Vui lòng đến đúng giờ.
          </p>
          <div className="d-grid gap-2 col-8 mx-auto">
            <Button variant="outline-primary" as={Link} to="/patient/history">
              Xem lịch sử
            </Button>
            <Button variant="link" as={Link} to="/">
              Về trang chủ
            </Button>
          </div>
        </Card>
      </Container>
    );
  }

  return (
    <div
      style={{
        backgroundColor: "#f0f2f5",
        minHeight: "100vh",
        paddingTop: "100px",
        paddingBottom: "50px",
      }}
    >
      <Container style={{ maxWidth: "1400px" }}>
        <div className="text-center mb-5">
          <h2 className="fw-bold text-uppercase" style={{ color: "#333" }}>
            Đăng Ký Khám Bệnh
          </h2>
          <p className="text-muted">
            Điền thông tin và chọn lịch phù hợp với bạn
          </p>
        </div>

        <Form onSubmit={handleBookingSubmit}>
          <Row className="g-4">
            {/* CỘT TRÁI: THÔNG TIN */}
            <Col lg={12}>
              <Card className="border-0 shadow-sm rounded-4 h-100">
                <Card.Body className="p-4">
                  <h5 className="fw-bold mb-4 d-flex align-items-center">
                    <span
                      className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-3"
                      style={{ width: 30, height: 30, fontSize: 14 }}
                    >
                      1
                    </span>
                    Thông Tin Chuyên Khoa
                  </h5>

                  {/* 1. Chọn Chuyên khoa */}
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-muted">
                      Chuyên khoa
                    </Form.Label>
                    <Form.Select
                      size="lg"
                      value={bookingData.specialtyId}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          specialtyId: e.target.value,
                          doctorId: "",
                          scheduleId: null,
                        })
                      }
                      className="border-0 bg-light fw-bold text-primary"
                      required
                    >
                      <option value="">-- Chọn Chuyên khoa --</option>
                      {specialties.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameSpecialty || s.name}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>

                  {/* 2. Chọn Bác sĩ */}
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-muted">
                      Bác sĩ phụ trách
                    </Form.Label>
                    <Form.Select
                      size="lg"
                      value={bookingData.doctorId}
                      onChange={(e) =>
                        setBookingData({
                          ...bookingData,
                          doctorId: e.target.value,
                          scheduleId: null,
                        })
                      }
                      disabled={!bookingData.specialtyId}
                      className="border-0 bg-light fw-bold text-dark"
                      required
                    >
                      <option value="">-- Chọn Bác sĩ --</option>
                      {filteredDoctors.map((d) => (
                        <option key={d.id} value={d.doctorId}>
                          {/* Lấy tên từ object user bên trong DoctorInfo */}
                          {d.user ? d.user.fullName : "Bác sĩ"} ({d.lever})
                        </option>
                      ))}
                    </Form.Select>
                    {bookingData.specialtyId &&
                      filteredDoctors.length === 0 && (
                        <div className="text-danger mt-2 small">
                          <i className="bi bi-exclamation-circle me-1"></i> Chưa
                          có bác sĩ thuộc chuyên khoa này.
                        </div>
                      )}
                  </Form.Group>

                  {/* 3. Chọn Dịch vụ */}
                  <Form.Group>
                    <Form.Label className="fw-semibold text-muted mb-3">
                      Dịch vụ mong muốn
                    </Form.Label>
                    {!bookingData.specialtyId ? (
                      <Alert variant="warning" className="small border-0">
                        <i className="bi bi-arrow-up me-2"></i>Vui lòng chọn
                        chuyên khoa trước
                      </Alert>
                    ) : (
                      <div
                        style={{
                          maxHeight: "400px",
                          overflowY: "auto",
                          paddingRight: "5px",
                        }}
                      >
                        {/* Lọc dịch vụ theo chuyên khoa (nếu có trường specialtyId) */}
                        {services
                          .filter(
                            (s) =>
                              !s.specialtyId ||
                              s.specialtyId == bookingData.specialtyId
                          )
                          .map((service) => {
                            const isSelected = bookingData.serviceIds.includes(
                              service.id
                            );
                            return (
                              <div
                                key={service.id}
                                onClick={() => handleServiceToggle(service.id)}
                                className="d-flex justify-content-between align-items-center p-3 mb-3 rounded-3 transition-all"
                                style={{
                                  backgroundColor: isSelected
                                    ? ACTIVE_SERVICE_BG
                                    : "#fff",
                                  border: `1px solid ${
                                    isSelected ? ACTIVE_SERVICE_BORDER : "#eee"
                                  }`,
                                  cursor: "pointer",
                                }}
                              >
                                <div>
                                  <div
                                    className={`fw-bold ${
                                      isSelected ? "text-primary" : "text-dark"
                                    }`}
                                  >
                                    {service.nameService}
                                  </div>
                                  <small className="text-muted">
                                    {service.duration} phút
                                  </small>
                                </div>
                                <div className="text-end">
                                  <Badge
                                    bg={isSelected ? "primary" : "light"}
                                    text={isSelected ? "light" : "dark"}
                                    className="py-2 px-3 rounded-pill"
                                  >
                                    {Number(service.price).toLocaleString(
                                      "vi-VN"
                                    )}{" "}
                                    đ
                                  </Badge>
                                </div>
                              </div>
                            );
                          })}

                        {services.filter(
                          (s) => s.specialtyId == bookingData.specialtyId
                        ).length === 0 && (
                          <div className="text-center text-muted py-3">
                            Chưa có dịch vụ nào cho khoa này.
                          </div>
                        )}
                      </div>
                    )}
                  </Form.Group>
                </Card.Body>
              </Card>
            </Col>

            {/* CỘT PHẢI */}
            <Col lg={12}>
              <div className="sticky-top" style={{ top: "100px", zIndex: 1 }}>
                <Card className="border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
                  <div className="bg-primary p-3 text-white text-center">
                    <h6 className="m-0 fw-bold text-uppercase">
                      Chọn Ngày Khám
                    </h6>
                  </div>
                  <Card.Body className="p-4 d-flex justify-content-center bg-white">
                    <DatePicker
                      selected={bookingData.selectedDate}
                      onChange={(date) =>
                        setBookingData({ ...bookingData, selectedDate: date })
                      }
                      minDate={new Date()}
                      inline
                      disabled={!bookingData.doctorId}
                    />
                  </Card.Body>
                </Card>

                <Card className="border-0 shadow-sm rounded-4 mb-4">
                  <Card.Body className="p-4">
                    <h6 className="fw-bold mb-3 text-muted">Khung giờ trống</h6>
                    {bookingData.doctorId ? (
                      <div className="d-flex flex-wrap gap-2">
                        {schedules.length > 0 ? (
                          schedules.map((schedule) => (
                            <Button
                              key={schedule.id}
                              variant={
                                bookingData.scheduleId === schedule.id
                                  ? "primary"
                                  : "outline-secondary"
                              }
                              className="rounded-pill py-2 px-3 fw-semibold"
                              onClick={() => handleSlotClick(schedule)}
                              style={{ fontSize: "0.9rem" }}
                            >
                              {schedule.timeStart.substring(0, 5)} -{" "}
                              {schedule.timeEnd.substring(0, 5)}
                            </Button>
                          ))
                        ) : (
                          <Alert
                            variant="secondary"
                            className="w-100 text-center border-0 small py-3 m-0"
                          >
                            Bác sĩ không có lịch vào ngày này.
                          </Alert>
                        )}
                      </div>
                    ) : (
                      <p className="small text-muted fst-italic">
                        Vui lòng chọn bác sĩ để xem lịch.
                      </p>
                    )}
                  </Card.Body>
                </Card>

                <Card className="border-0 shadow rounded-4 bg-white">
                  <Card.Body className="p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="text-muted">Tổng chi phí dự kiến</span>
                      <span className="fs-4 fw-bold text-danger">
                        {bookingData.totalPrice.toLocaleString("vi-VN")} đ
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mb-4 small text-muted">
                      <span>
                        <i className="bi bi-calendar-event me-2"></i>
                        {moment(bookingData.selectedDate).format("DD/MM/YYYY")}
                      </span>
                      <span>
                        <i className="bi bi-clock me-2"></i>
                        {bookingData.timeStart
                          ? `${bookingData.timeStart.substring(0, 5)}`
                          : "--:--"}
                      </span>
                    </div>
                    <Button
                      onClick={handleBookingSubmit}
                      disabled={
                        isProcessing ||
                        !bookingData.scheduleId ||
                        bookingData.serviceIds.length === 0
                      }
                      variant="warning"
                      size="lg"
                      className="w-100 text-white fw-bold py-3 rounded-3 shadow-sm text-uppercase"
                      style={{ background: "#ffc107", border: "none" }}
                    >
                      {isProcessing ? (
                        <Spinner animation="border" size="sm" />
                      ) : (
                        "Xác nhận đặt lịch"
                      )}
                    </Button>
                  </Card.Body>
                </Card>
              </div>
            </Col>
          </Row>
        </Form>
      </Container>
    </div>
  );
};

export default Booking;
