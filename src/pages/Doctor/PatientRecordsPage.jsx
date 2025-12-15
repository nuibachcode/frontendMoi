import React, { useState, useEffect } from "react";
import {
  Form,
  Row,
  Col,
  Card,
  Button,
  Table,
  InputGroup,
  Badge,
  Spinner,
} from "react-bootstrap";
import axios from "axios";
import moment from "moment";

const PatientRecordsPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);

  // Lấy user info từ localStorage (Bác sĩ đang đăng nhập)
  const user = JSON.parse(localStorage.getItem("user"));

  // 1. Gọi API khi component load
  useEffect(() => {
    if (user && user.id) {
      fetchPatients();
    }
  }, []);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");

      // Gọi API Backend: Lấy danh sách bệnh nhân của bác sĩ
      const res = await axios.get(
        `http://localhost:8080/api/bookings/doctor-patients?doctorId=${user.id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Xử lý kết quả trả về
      if (res.data && res.data.EC === 0) {
        setPatients(res.data.DT); // Gán mảng dữ liệu vào state
      } else {
        console.log("Lỗi backend:", res.data.EM);
      }
    } catch (error) {
      console.log("Lỗi kết nối:", error);
    } finally {
      setLoading(false);
    }
  };

  // 2. Logic tìm kiếm (Client-side filtering)
  const filteredPatients = patients.filter((patient) => {
    // Chuyển tất cả về chữ thường để tìm kiếm không phân biệt hoa thường
    const name = patient.fullName ? patient.fullName.toLowerCase() : "";
    const phone = patient.phoneNumber ? patient.phoneNumber : ""; // Lưu ý: JSON trả về phoneNumber
    const addr = patient.address ? patient.address.toLowerCase() : "";
    const search = searchTerm.toLowerCase();

    return (
      name.includes(search) || phone.includes(search) || addr.includes(search)
    );
  });

  return (
    <div className="patient-records-page container py-4">
      <h3 className="mb-4 text-primary fw-bold border-bottom pb-2">
        <i className="bi bi-journal-medical me-2"></i>Hồ sơ Bệnh nhân
      </h3>

      {/* Thanh tìm kiếm */}
      <Card className="shadow-sm mb-4 border-0 rounded-4">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={8}>
              <InputGroup>
                <InputGroup.Text className="bg-white text-primary border-end-0">
                  <i className="bi bi-search"></i>
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Tìm kiếm theo Tên, SĐT hoặc Địa chỉ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border-start-0 ps-0 py-2"
                />
              </InputGroup>
            </Col>
            <Col md={4} className="text-end mt-3 mt-md-0">
              <Button
                variant="outline-primary"
                onClick={fetchPatients}
                className="px-4 fw-bold"
              >
                <i className="bi bi-arrow-clockwise me-1"></i> Tải lại
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Bảng danh sách */}
      <Card className="shadow border-0 rounded-4 overflow-hidden">
        <Card.Header className="bg-white py-3 border-bottom">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="m-0 fw-bold text-secondary">
              Danh sách Bệnh nhân ({filteredPatients.length})
            </h5>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <Table striped hover responsive className="m-0 align-middle">
            <thead className="bg-light text-secondary">
              <tr>
                <th className="ps-4 py-3">#</th>
                <th>Họ và Tên</th>
                <th>Số điện thoại</th>
                <th>Địa chỉ</th>
                <th>Lần khám cuối</th>
                <th className="text-center">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2 text-muted">Đang tải dữ liệu...</p>
                  </td>
                </tr>
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map((patient, index) => (
                  <tr key={patient.id}>
                    <td className="ps-4 fw-bold text-muted">{index + 1}</td>

                    <td>
                      <div
                        className="fw-bold text-primary"
                        style={{ fontSize: "1.05rem" }}
                      >
                        {patient.fullName}
                      </div>
                    </td>

                    <td>
                      {patient.phoneNumber ? (
                        <span className="fw-semibold">
                          {patient.phoneNumber}
                        </span>
                      ) : (
                        <span className="text-muted fst-italic">--</span>
                      )}
                    </td>

                    <td>
                      <div
                        className="d-inline-block text-truncate text-secondary"
                        style={{ maxWidth: "200px" }}
                        title={patient.address}
                      >
                        <i className="bi bi-geo-alt me-1 text-muted"></i>
                        {patient.address || "Chưa cập nhật"}
                      </div>
                    </td>

                    <td>
                      {patient.lastVisit ? (
                        <Badge bg="info" text="dark" className="px-2 py-1">
                          {moment(patient.lastVisit).format("DD/MM/YYYY")}
                        </Badge>
                      ) : (
                        <span className="text-muted">N/A</span>
                      )}
                    </td>

                    <td className="text-center">
                      <Button
                        variant="light"
                        size="sm"
                        className="text-primary"
                        title="Xem chi tiết"
                      >
                        <i className="bi bi-eye-fill"></i>
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-5">
                    <div
                      className="text-muted mb-2"
                      style={{ fontSize: "2.5rem" }}
                    >
                      <i className="bi bi-folder-x"></i>
                    </div>
                    <h5 className="text-muted">
                      Không tìm thấy bệnh nhân nào.
                    </h5>
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
};

export default PatientRecordsPage;
