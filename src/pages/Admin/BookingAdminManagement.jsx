import React, { useEffect, useState } from "react";
import {
  Table,
  Badge,
  Button,
  Card,
  Container,
  Modal,
  Form,
  Alert,
  Spinner,
  Pagination,
  Row,
  Col,
  InputGroup,
} from "react-bootstrap";
import axios from "axios";
import moment from "moment";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const BookingAdminManagement = () => {
  // --- STATE DỮ LIỆU ---
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  // --- STATE BỘ LỌC & PHÂN TRANG ---
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10); // Số lượng hiển thị trên 1 trang

  // --- STATE MODAL THANH TOÁN ---
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [paymentData, setPaymentData] = useState({
    amount: 0,
    method: "TIEN_MAT",
    note: "",
  });

  useEffect(() => {
    fetchBookings();
  }, []);

  // 1. GỌI API LẤY TẤT CẢ DỮ LIỆU
  const fetchBookings = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/bookings", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.EC === 0) {
        // Map dữ liệu để xử lý null/undefined trước khi render
        const mappedData = res.data.DT.map((item) => {
          let patientObj = item.patientInfo || { fullName: "---", phone: "" };
          // Kiểm tra role nếu cần thiết, ở đây ưu tiên hiển thị tên

          let doctorObj = item.scheduleInfo?.doctorInfo || { fullName: "---" };

          return {
            ...item,
            services:
              item.bookingServiceAssociations?.map((bs) => ({
                id: bs.serviceId,
                nameService: bs.service?.nameService || "Dịch vụ",
                price: bs.priceAtBooking,
              })) || [],
            User: patientObj,
            Schedule: { User: doctorObj },
          };
        });

        // Sắp xếp ID giảm dần (Mới nhất lên đầu)
        setBookings(mappedData.sort((a, b) => b.id - a.id));
      }
    } catch (error) {
      console.log(error);
    }
    setLoading(false);
  };

  // 2. LOGIC LỌC DỮ LIỆU (SEARCH + DATE)
  const filteredBookings = bookings.filter((item) => {
    // a. Lọc theo từ khóa (Tên BN, SĐT, Tên BS)
    const searchLower = searchTerm.toLowerCase();
    const pName = item.User?.fullName?.toLowerCase() || "";
    const pPhone = item.User?.phone || "";
    const docName = item.Schedule?.User?.fullName?.toLowerCase() || "";
    const matchSearch =
      pName.includes(searchLower) ||
      pPhone.includes(searchLower) ||
      docName.includes(searchLower);

    // b. Lọc theo ngày (Date Range)
    let matchDate = true;
    if (startDate || endDate) {
      const itemDate = moment(item.dateBooking); // Ngày của lịch hẹn

      if (startDate && endDate) {
        matchDate = itemDate.isBetween(
          moment(startDate).startOf("day"),
          moment(endDate).endOf("day"),
          null,
          "[]"
        );
      } else if (startDate) {
        matchDate = itemDate.isSameOrAfter(moment(startDate).startOf("day"));
      } else if (endDate) {
        matchDate = itemDate.isSameOrBefore(moment(endDate).endOf("day"));
      }
    }

    return matchSearch && matchDate;
  });

  // 3. LOGIC PHÂN TRANG
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredBookings.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);

  const handlePageChange = (pageNumber) => setCurrentPage(pageNumber);

  // 4. XỬ LÝ TRẠNG THÁI
  const handleUpdateStatus = async (bookingId, newStatus) => {
    const statusMap = { confirmed: "CONFIRMED", cancelled: "CANCELLED" };
    const statusToSend = statusMap[newStatus] || newStatus;

    if (!window.confirm(`Xác nhận chuyển trạng thái?`)) return;

    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `http://localhost:8080/api/bookings/${bookingId}`,
        { status: statusToSend },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.EC === 0) {
        alert("Thành công!");
        fetchBookings();
      }
    } catch (e) {
      alert("Lỗi cập nhật");
    }
  };

  // 5. XỬ LÝ THANH TOÁN
  const handleOpenPayment = (booking) => {
    const total = booking.services.reduce(
      (acc, s) => acc + Number(s.price || 0),
      0
    );
    setSelectedBooking(booking);
    setPaymentData({ amount: total, method: "TIEN_MAT", note: "" });
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = async () => {
    try {
      const token = localStorage.getItem("token");
      const payload = {
        bookingId: selectedBooking.id,
        amount: paymentData.amount,
        method: paymentData.method,
        note: paymentData.note,
        transactionCode: `TRX_${Date.now()}`,
      };

      // Gọi Payment Service
      await axios.post("http://localhost:8080/api/payments", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Cập nhật Booking -> COMPLETED
      await axios.put(
        `http://localhost:8080/api/bookings/${selectedBooking.id}`,
        { status: "COMPLETED" },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Thanh toán thành công!");
      setShowPaymentModal(false);
      fetchBookings();
    } catch (e) {
      alert("Lỗi thanh toán: " + (e.response?.data?.EM || "Lỗi hệ thống"));
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || "").toLowerCase();
    switch (s) {
      case "pending":
        return (
          <Badge bg="warning" text="dark">
            Chờ xác nhận
          </Badge>
        );
      case "confirmed":
        return <Badge bg="primary">Đã xác nhận</Badge>;
      case "completed":
        return <Badge bg="success">Đã thanh toán</Badge>;
      case "cancelled":
        return <Badge bg="danger">Đã hủy</Badge>;
      default:
        return <Badge bg="secondary">{status}</Badge>;
    }
  };

  return (
    <Container fluid className="py-4 bg-light min-vh-100">
      {/* HEADER & FILTER */}
      <Card className="shadow-sm border-0 mb-4 rounded-4">
        <Card.Body>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center mb-3">
            <div>
              <h3 className="text-primary fw-bold m-0">
                <i className="bi bi-calendar-check me-2"></i>Quản Lý Lịch Hẹn
              </h3>
              <p className="text-muted m-0">
                Theo dõi, xác nhận và xử lý thanh toán
              </p>
            </div>
          </div>

          <Row className="g-3">
            {/* TÌM KIẾM */}
            <Col md={4}>
              <InputGroup>
                <InputGroup.Text className="bg-white">
                  <i className="bi bi-search"></i>
                </InputGroup.Text>
                <Form.Control
                  placeholder="Tìm tên, SĐT..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </InputGroup>
            </Col>

            {/* LỌC NGÀY (Start Date) */}
            <Col md={3}>
              <DatePicker
                selected={startDate}
                onChange={(date) => {
                  setStartDate(date);
                  setCurrentPage(1);
                }}
                selectsStart
                startDate={startDate}
                endDate={endDate}
                placeholderText="Từ ngày..."
                className="form-control"
                dateFormat="dd/MM/yyyy"
              />
            </Col>

            {/* LỌC NGÀY (End Date) */}
            <Col md={3}>
              <DatePicker
                selected={endDate}
                onChange={(date) => {
                  setEndDate(date);
                  setCurrentPage(1);
                }}
                selectsEnd
                startDate={startDate}
                endDate={endDate}
                minDate={startDate}
                placeholderText="Đến ngày..."
                className="form-control"
                dateFormat="dd/MM/yyyy"
              />
            </Col>

            {/* NÚT RESET */}
            <Col md={2}>
              <Button
                variant="outline-secondary"
                className="w-100"
                onClick={() => {
                  setStartDate(null);
                  setEndDate(null);
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i> Làm mới
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* TABLE */}
      <Card className="shadow border-0 rounded-4 overflow-hidden">
        <Card.Body className="p-0">
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <>
              <Table hover responsive className="align-middle m-0">
                <thead className="bg-primary text-white">
                  <tr>
                    <th className="ps-4 py-3">ID</th>
                    <th>Bệnh nhân / SĐT</th>
                    <th>Bác sĩ phụ trách</th>
                    <th>Ngày & Giờ</th>
                    <th>Dịch vụ</th>
                    <th>Trạng thái</th>
                    <th className="text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.length > 0 ? (
                    currentItems.map((item) => (
                      <tr key={item.id}>
                        <td className="ps-4 fw-bold text-muted">#{item.id}</td>
                        <td>
                          <div className="fw-bold text-dark">
                            {item.User?.fullName}
                          </div>
                          <div className="small text-muted">
                            <i className="bi bi-telephone me-1"></i>
                            {item.User?.phone}
                          </div>
                        </td>
                        <td>
                          <span className="text-primary fw-semibold">
                            {item.Schedule?.User?.fullName}
                          </span>
                        </td>
                        <td>
                          <div className="fw-bold">
                            {item.dateBooking
                              ? moment(item.dateBooking).format("DD/MM/YYYY")
                              : ""}
                          </div>
                          <Badge bg="light" text="dark" className="border mt-1">
                            {item.timeStart} - {item.timeEnd}
                          </Badge>
                        </td>
                        <td>
                          {item.services?.length > 0 ? (
                            item.services.map((s, idx) => (
                              <div key={idx} className="small text-secondary">
                                • {s.nameService}
                              </div>
                            ))
                          ) : (
                            <span className="small text-muted fst-italic">
                              Khám thường
                            </span>
                          )}
                        </td>
                        <td>{getStatusBadge(item.status)}</td>
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-2">
                            {item.status === "PENDING" && (
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() =>
                                  handleUpdateStatus(item.id, "confirmed")
                                }
                              >
                                <i className="bi bi-check-lg"></i> Duyệt
                              </Button>
                            )}
                            {item.status === "CONFIRMED" && (
                              <Button
                                variant="success"
                                size="sm"
                                onClick={() => handleOpenPayment(item)}
                              >
                                <i className="bi bi-cash-coin"></i> Thu tiền
                              </Button>
                            )}
                            {item.status !== "COMPLETED" &&
                              item.status !== "CANCELLED" && (
                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  onClick={() =>
                                    handleUpdateStatus(item.id, "cancelled")
                                  }
                                >
                                  <i className="bi bi-x-lg"></i> Hủy
                                </Button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="text-center py-5 text-muted">
                        Không tìm thấy dữ liệu phù hợp
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>

              {/* PAGINATION */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-end p-3 bg-white border-top">
                  <Pagination className="m-0">
                    <Pagination.Prev
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    />
                    {[...Array(totalPages)].map((_, i) => (
                      <Pagination.Item
                        key={i + 1}
                        active={i + 1 === currentPage}
                        onClick={() => handlePageChange(i + 1)}
                      >
                        {i + 1}
                      </Pagination.Item>
                    ))}
                    <Pagination.Next
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    />
                  </Pagination>
                </div>
              )}
            </>
          )}
        </Card.Body>
      </Card>

      {/* MODAL THANH TOÁN */}
      <Modal
        show={showPaymentModal}
        onHide={() => setShowPaymentModal(false)}
        centered
      >
        <Modal.Header closeButton className="bg-success text-white">
          <Modal.Title>Xác nhận Thu tiền</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Bệnh nhân</Form.Label>
              <Form.Control
                type="text"
                value={selectedBooking?.User?.fullName || ""}
                disabled
                className="fw-bold bg-light"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="text-success fw-bold">
                Tổng tiền (VNĐ)
              </Form.Label>
              <Form.Control
                type="number"
                value={paymentData.amount}
                onChange={(e) =>
                  setPaymentData({ ...paymentData, amount: e.target.value })
                }
                className="fs-3 text-success fw-bold"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Hình thức</Form.Label>
              <Form.Select
                value={paymentData.method}
                onChange={(e) =>
                  setPaymentData({ ...paymentData, method: e.target.value })
                }
              >
                <option value="TIEN_MAT">Tiền mặt</option>
                <option value="CHUYEN_KHOAN">Chuyển khoản</option>
                <option value="THE_TIN_DUNG">Thẻ tín dụng</option>
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label>Ghi chú</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={paymentData.note}
                onChange={(e) =>
                  setPaymentData({ ...paymentData, note: e.target.value })
                }
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowPaymentModal(false)}
          >
            Hủy
          </Button>
          <Button variant="success" onClick={handleConfirmPayment}>
            Xác nhận
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default BookingAdminManagement;
